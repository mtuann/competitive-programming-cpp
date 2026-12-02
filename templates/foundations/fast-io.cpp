// Template: fast I/O
// Use when input or output is large but the problem still fits standard C++ streams.
// Signal: large ordinary stdin/stdout (about 10^5 numbers or more), no interactive protocol.
// Assumes: iostream-only policy after disabling sync.
// Exposes: init_fast_io() plus a minimal main().
// Complexity: same asymptotic work; stream setup is a constant-factor choice.
// Main trap: mixing iostreams with scanf / printf after disabling sync; using endl (it flushes) in a loop.
//            In an interactive problem, flush after every query (cout << flush or endl).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/cpp-language/
//   Notebook: https://mtuann.github.io/competitive-programming-cpp/notebook/foundations-cheatsheet/

#include <iostream>

using namespace std;

static void init_fast_io() {
    ios::sync_with_stdio(false);  // C++ streams stop syncing with C stdio and use their own buffer
    cin.tie(nullptr);             // reading cin no longer flushes cout first
}

int main() {
    init_fast_io();

    return 0;
}
