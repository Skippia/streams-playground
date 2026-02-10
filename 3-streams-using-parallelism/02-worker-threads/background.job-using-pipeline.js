// background.job.ts
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import split from 'split';
import { parentPort } from 'node:worker_threads';
parentPort.once('message', async (pathToFile) => {
    console.log('Run background job: ', pathToFile);
    try {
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
        }).catch(err => {
            if (err.code !== 'ERR_STREAM_PREMATURE_CLOSE') {
                throw err;
            }
        });
        // Signal that the job is done
        parentPort.postMessage({
            status: 'done'
        });
    }
    catch (error) {
        parentPort.postMessage({
            status: 'error',
            message: error.message
        });
    }
});
