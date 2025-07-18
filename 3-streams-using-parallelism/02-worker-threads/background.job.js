import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import split from 'split';
import { parentPort } from 'node:worker_threads';
parentPort.once('message', async (pathToFile) => {
    console.log('Run background job: ', pathToFile);
    try {
        /**
         * 1. Read the file
         * 2. Split the file into lines
         * 3. Process each line (filter only gmail emails)
         */
        await pipeline(createReadStream(pathToFile), split(), async function* (source) {
            for await (const chunk of source) {
                if (!chunk.length)
                    continue;
                const item = JSON.parse(chunk);
                if (!item.email.includes('gmail'))
                    continue;
                parentPort.postMessage({
                    status: 'success',
                    message: item
                });
            }
        });
    }
    catch (error) {
        parentPort.postMessage({
            status: 'error',
            message: error.message
        });
    }
});
