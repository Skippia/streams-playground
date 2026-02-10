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
                console.log('[5] End merging stream');
                passThrough.emit('end');
            }
        });
    }
    return passThrough;
}
function setupWorkerAsStream(worker, pathToFile) {
    const outputStream = new Readable({ read() { } });
    worker.on('message', ({ status, message }) => {
        if (status === 'error') {
            console.log({
                msg: 'got an error!', file: pathToFile,
                threadId: worker.threadId,
                message
            });
            outputStream.push(null);
        }
        else if (status === 'success') {
            outputStream.push(JSON.stringify({
                ...message,
                file: pathToFile,
                threadId: worker.threadId
            }).concat("\n"));
        }
        else if (status === 'done') {
            console.log('[4] Worker is done, terminate it');
            worker.terminate();
        }
    });
    worker.once('exit', (code) => {
        console.log(`[6] Worker is exited with code ${code}`);
    });
    worker.postMessage(pathToFile);
    return outputStream;
}
const initializeWorkerStreams = async () => {
    // const backgroundJobPath = './background.job.js'
    // const backgroundJobPath = './background.job-using-readline.js'
    const backgroundJobPath = './background.job-using-pipeline.js';
    const files = (await readdir('./database'))
        .filter(item => !item.includes('output'));
    const counters = {};
    const workerStreams = [];
    for (const file of files) {
        const worker = new Worker(backgroundJobPath);
        counters[worker.threadId] = { counter: 1 };
        const stream = setupWorkerAsStream(worker, `./database/${file}`);
        workerStreams.push(stream);
    }
    return { workerStreams, counters };
};
const run = async () => {
    const { workerStreams, counters } = await initializeWorkerStreams();
    const allStreams = merge(workerStreams);
    await pipeline(allStreams, async function* (source) {
        for await (const chunk of source) {
            for (const line of chunk.toString().trim().split('\n')) {
                const { file, ...data } = JSON.parse(line);
                const counter = counters[data.threadId].counter++;
                // console.log(`${file} found ${counter} so far...`)
                yield JSON.stringify(data).concat('\n');
            }
        }
    }, output);
    console.timeEnd('worker-threads-processes');
};
run();
