import { readdir } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { Readable, PassThrough } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { Worker } from 'node:worker_threads';
const output = createWriteStream('./database/output-gmail.ndjson');
console.time('worker-threads-processes');
function merge(readableStreams) {
    let passThrough = new PassThrough();
    let waiting = readableStreams.length;
    for (const stream of readableStreams) {
        stream
            .pipe(passThrough, { end: false });
        stream.once('end', () => {
            waiting--;
            if (waiting === 0) {
                passThrough.end();
            }
        });
    }
    return passThrough;
}
function setupWorkerAsStream(worker, pathToFile) {
    const stream = new Readable({
        read() { }
    });
    // Listen answer from worker and push it to stream
    worker.on('message', ({ status, message }) => {
        if (status === 'error') {
            console.log({
                msg: 'got an error!',
                file: pathToFile,
                message
            });
            // this will make our stream for this file stop
            stream.emit('end');
            return;
        }
        stream.push(JSON.stringify({
            ...message,
            file: pathToFile,
        }).concat("\n"));
    });
    // Send "job" to the worker (run it)
    worker.postMessage(pathToFile);
    return stream;
}
const initializeWorkerStreams = async () => {
    const backgroundJobPath = './background.job.js';
    const files = (await readdir('./database'))
        .filter(item => !item.includes('output'));
    const workerStreams = [];
    const workers = [];
    let i = 0;
    for (const file of files) {
        const worker = new Worker(backgroundJobPath);
        worker.once('exit', () => {
            console.log('worker terminate');
        });
        // Initialize and run worker
        const stream = setupWorkerAsStream(worker, `./database/${file}`);
        stream.on('end', () => {
            console.log('stream end');
            worker.terminate();
        });
        workerStreams.push(stream);
        workers.push(worker);
    }
    return { workerStreams, workers };
};
const run = async () => {
    const { workerStreams, workers } = await initializeWorkerStreams();
    const allStreams = merge(workerStreams);
    await pipeline(allStreams, async function* (source) {
        for await (const chunk of source) {
            for (const line of chunk.toString().trim().split('\n')) {
                const { file, ...data } = JSON.parse(line);
                yield JSON.stringify(data).concat('\n');
            }
        }
    }, output);
    console.timeEnd('worker-threads-processes');
};
run();
