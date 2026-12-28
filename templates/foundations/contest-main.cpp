// Template: contest main
// Use when you want the smallest clean starting point for a single-file solution.
// Signal: ordinary batch problem, one-file solution, no reusable structure needed yet.
// Assumes: standard C++ streams only (no scanf / printf), single-file submission.
// Exposes: solve() for one test case, main() with fast iostream setup and an optional test-count loop,
//          dbg(x) that prints to cerr only when compiled with -DLOCAL.
// Complexity: no algorithmic cost; starter scaffold only.
// Main trap: leaving local-only output in the judged build; forgetting to uncomment `cin >> t`.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/cpp-language/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/cpp-language/weirdalgorithm/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/cpp-language/missingnumber/
// Release:
//   c++ -std=c++20 -O2 -Wall -Wextra -pedantic main.cpp -o main
// Debug:
//   c++ -std=c++20 -O0 -g -Wall -Wextra -Wshadow -fsanitize=address,undefined -fno-sanitize-recover=all -DLOCAL main.cpp -o main_dbg

#include <iostream>

using namespace std;

#ifdef LOCAL
#define dbg(x) cerr << #x << " = " << (x) << '\n'
#else
#define dbg(x) ((void)0)
#endif

void solve() {
    // Read one test case, compute, print with '\n' (not endl).
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int t = 1;
    // cin >> t;  // uncomment when the input starts with the number of test cases
    while (t--) {
        solve();
    }
    return 0;
}
