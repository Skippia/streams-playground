import { createReadStream } from 'node:fs';
import split from 'split';
import { parentPort } from 'node:worker_threads';
import { pipeline } from 'node:stream/promises';
parentPort.once('message', async (pathToFile) => {
    console.log('Run background job: ', pathToFile);
    try {
        await pipeline(createReadStream(pathToFile), split(), async function* (source) {
            for await (const chunk of source) {
                if (!chunk.length)
                    return;
                const item = JSON.parse(chunk);
                if (!item.email.includes('gmail'))
                    return;
                parentPort.postMessage({
                    status: 'success',
                    message: item
                });
            }
        }).catch(error => {
            if (error.code !== 'ERR_STREAM_PREMATURE_CLOSE') {
                return Promise.reject(new Error(error));
            }
        });
        console.log('[3] Worker has finished its work');
        // parentPort!.postMessage({
        //   status: 'done'
        // })
    }
    catch (error) {
        parentPort.postMessage({
            status: 'error',
            message: error.message
        });
    }
});
