import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { parentPort } from 'node:worker_threads';
parentPort.once('message', async (pathToFile) => {
    console.log('Run background job:', pathToFile);
    try {
        const rl = createInterface({
            input: createReadStream(pathToFile, { encoding: 'utf8' }),
            crlfDelay: Infinity,
        });
        for await (const line of rl) {
            if (!line)
                continue;
            let item;
            try {
                item = JSON.parse(line);
            }
            catch {
                // invalid JSON → skip
                continue;
            }
            if (!item.email.includes('gmail'))
                continue;
            parentPort.postMessage({
                status: 'success',
                message: item,
            });
        }
        console.log('[2] Filtering stream in worker has been ended');
        parentPort.postMessage({ status: 'done' });
        console.log('[3] Worker has finished its work');
    }
    catch (error) {
        parentPort.postMessage({
            status: 'error',
            message: error.message,
        });
    }
});
