// Case study for CSSE2310 (Computer Systems Principles and Programming, UQ).
// Code is shared with the course coordinator's permission. Excerpts are from
// the repo; ones marked "simplified" have branches trimmed for readability.
// The server demo is an illustration of the design, not the real program.
// Rewrite anything in your own voice.

export const csse2310 = {
  title: 'Systems Programming in C',
  kicker: 'systems programming · coursework',
  tagline:
    "Three Linux programs written in C for UQ's CSSE2310: a multi-threaded image-processing server and client, a parallel find-and-run tool built on processes and pipes, and a word game.",

  meta: [
    { label: 'Context', value: 'CSSE2310, University of Queensland' },
    { label: 'Stack', value: 'C, POSIX threads, sockets, signals' },
  ],

  hero: {
    type: 'server',
    caption:
      'An interactive illustration of how my image server handles load. Send clients, change the connection limit, and send SIGHUP to make the signal thread print its statistics.',
  },

  stats: [
    { value: '3', label: 'programs' },
    { value: '≈3,800', label: 'lines of C' },
    { value: 'pthreads', label: 'threads and semaphores' },
    { value: 'fork · pipe', label: 'processes and pipelines' },
  ],

  sections: [
    {
      id: 'course',
      title: 'The course',
      blocks: [
        {
          type: 'p',
          text: 'CSSE2310 teaches systems programming in C on Linux: managing memory by hand, starting and coordinating processes, handling signals, writing multi-threaded code, and talking over the network. Each assignment is a complete program that has to match a detailed specification exactly, down to its error messages and exit codes.',
        },
      ],
    },
    {
      id: 'image-server',
      title: 'A multi-threaded image server',
      blocks: [
        {
          type: 'p',
          text: 'The largest project is a pair of programs. **uqimageclient** sends an image to the server over TCP as an HTTP request, asking it to **rotate**, **flip** or **scale** the image. **uqimageproc** applies the change with the FreeImage library and sends the result back.',
        },
        {
          type: 'list',
          items: [
            '**One thread per client.** Every connection gets its own detached thread, so a slow client never holds up the others.',
            '**A connection limit.** With `--maxConns`, a semaphore caps how many clients are served at once. The main thread waits on it *before* accepting the next connection, so extra clients queue instead of overloading the server.',
            '**Shared statistics without races.** Counts of connected clients, completed clients, successful and failed requests, and image operations are shared by every thread, so each update is protected by a lock.',
            '**Safe signal handling.** `SIGHUP` is blocked in every thread except one dedicated signal thread, which waits for it and prints the statistics to stderr. That avoids doing unsafe work inside a signal handler.',
            '**A careful client.** The client validates its arguments, streams the image in and out, and exits with a specific error code if the server disconnects or the request fails.',
          ],
        },
        {
          type: 'p',
          text: "The heart of the server is its accept loop. The semaphore is taken *before* `accept()`, so once the limit is reached the server simply stops taking new connections until a client thread finishes and gives its slot back:",
        },
        {
          type: 'code',
          file: 'uqimageproc.c',
          code: `while (1) {
    // Check max connections
    if (maxConns > 0) {
        sem_wait(&stats->maxConnsLock);
    }

    fromAddrSize = sizeof(struct sockaddr_in);
    // Block, waiting for a new connection.
    fd = accept(fdServer, (struct sockaddr*)&fromAddr, &fromAddrSize);
    if (fd < 0) { // If connection could NOT be accepted
        if (maxConns > 0) {
            sem_post(&stats->maxConnsLock);
        }
        continue;
    }

    // Create thread for a single client
    ClientData* clientData = malloc(sizeof(ClientData));
    clientData->clientFd = fd;
    clientData->serverStats = stats;
    pthread_t threadID;
    pthread_create(&threadID, NULL, client_thread, clientData);
    pthread_detach(threadID);
}`,
        },
        {
          type: 'p',
          text: "Every thread updates the shared statistics through one function, which uses a second semaphore as a lock so two threads can never change a counter at the same time:",
        },
        {
          type: 'code',
          file: 'uqimageproc.c (excerpt)',
          code: `void change_stats(ServerStats* stats, StatChange type)
{
    // Wait for semaphore
    sem_wait(&stats->statsLock);

    // Increment / Decrement appropriate stats counter
    switch (type) {
    case CONNECT: // When new client connects
        stats->currentClients++;
        break;
    case DISCONNECT: // When a client disconnects
        stats->totalClients++;
        stats->currentClients--;
        break;
    // ... HTTP success / failure and image operations
    }

    // Post semaphore
    sem_post(&stats->statsLock);
}`,
        },
        {
          type: 'p',
          text: "For signals, `SIGHUP` is blocked before any other thread starts, so every thread inherits the block. One dedicated thread then waits for it with `sigwait()`, which runs as ordinary code rather than inside a signal handler, where most functions aren't safe to call:",
        },
        {
          type: 'code',
          file: 'uqimageproc.c (excerpt)',
          code: `// Signal Mask for SIGHUP
sigset_t set;
sigemptyset(&set);
sigaddset(&set, SIGHUP);
pthread_sigmask(SIG_BLOCK, &set, NULL);

// ... in the dedicated signal thread:
while (1) {
    sigwait(&set, &signal);
    // If signal is SIGHUP print statistics
    if (signal == SIGHUP) {
        fprintf(stderr, currentClientsMsg, stats->currentClients);
        fprintf(stderr, finishedClientsMsg, stats->totalClients);
        // ... the other three statistics
        fflush(stderr);
    }
}`,
        },
      ],
    },
    {
      id: 'findexec',
      title: 'uqfindexec: running commands across files',
      blocks: [
        {
          type: 'p',
          text: '**uqfindexec** works like `find … -exec`: it walks a directory and runs a command on every file, replacing `{}` with the file\'s name. The command can be a whole pipeline, such as `cat {} | wc -l`.',
        },
        {
          type: 'list',
          items: [
            '**Processes and pipes.** Each command in a pipeline runs as its own child process, with pipes connecting one stage\'s output to the next stage\'s input, and the parent waits for every child and checks how it exited.',
            '**Parallel mode.** With `--parallel`, it starts the commands for all files at once instead of one file at a time.',
            '**Options.** `--descend` walks into subdirectories, `--allfiles` includes hidden files, and `--statistics` reports how many commands succeeded and failed.',
            '**Interrupts.** If you press Ctrl-C, it finishes cleanly and still reports its statistics instead of dying halfway through.',
          ],
        },
        {
          type: 'p',
          text: "Each stage of a pipeline is a forked child. The child wires its standard input and output to the pipes on either side and then becomes the command with `execvp()`. The parent's job is the bookkeeping: closing each pipe end as soon as it's no longer needed, so every stage sees end-of-file at the right moment:",
        },
        {
          type: 'code',
          file: 'uqfindexec.c (simplified excerpt)',
          code: `pid_t pid = fork(); // Fork!

if (!pid) { // child
    if (cmdIdx > 0 && pipeline->numCmds > 1) {
        redirect_from_pipe(*prevPipe);   // stdin  <- previous command
    }
    if (cmdIdx < pipeline->numCmds - 1 && pipeline->numCmds > 1) {
        redirect_to_pipe(nextPipe);      // stdout -> next command
    }
    execvp(cmd[0], cmd);
    fprintf(stderr, execError, cmd[0], fileName); // Process failed!
    _exit(CHILD_PROCESS_ERROR);
} else { // Parent
    if (nextPipe) { // Next child process doesn't need write end of pipe.
        close(nextPipe[WRITE]);
    }
    if (cmdIdx > 0) { // Close fully used pipe
        close(*prevPipe);
    }
    // Current pipe read end becomes prevPipe for next process
    if (nextPipe && cmdIdx < pipeline->numCmds - 1) {
        *prevPipe = nextPipe[READ];
    }
}`,
        },
      ],
    },
    {
      id: 'unscramble',
      title: 'uqunscramble: a word game',
      blocks: [
        {
          type: 'p',
          text: '**uqunscramble** gives you a set of letters and checks each word you make against a dictionary. A word scores one point per letter, plus a **10-point bonus** for using every letter. When you quit, it lists every valid word you could have made and the highest possible score.',
        },
        {
          type: 'p',
          text: 'The letters, dictionary file and minimum word length can all be set on the command line. Underneath, it is an exercise in dynamic memory: word lists that grow as needed, and every allocation freed by the end.',
        },
      ],
    },
    {
      // TODO: make these your own takeaways.
      id: 'takeaways',
      title: 'What I took away',
      blocks: [
        {
          type: 'list',
          items: [
            '**Concurrency is about shared state.** The hard part of the server wasn\'t starting threads but deciding exactly what they share and protecting it.',
            '**Read the specification like a contract.** Matching exact output and exit codes for every error case trained me to handle edge cases deliberately rather than as an afterthought.',
            '**Memory is your responsibility.** Writing C without a garbage collector, and checking with valgrind, made me much more careful about who owns each piece of memory.',
          ],
        },
      ],
    },
  ],
}
