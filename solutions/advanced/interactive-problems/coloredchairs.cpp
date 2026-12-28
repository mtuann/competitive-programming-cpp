// Problem: Colored Chairs
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/3273
// Topic: interactive problems, binary search on a parity invariant
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/interactive-problems/
// Idea: walk the circle as the path 1, 2, ..., n, n+1 where chair n+1 is chair 1. If a stretch l..r has no two
// equal neighbors, its colors alternate, so color(l) == color(r) exactly when r - l is even. Call [l, r] "bad" when
// that test fails: then it holds an equal pair. [1, n+1] is bad (same chair, n edges, n odd). Ask the middle chair m:
// [l, m] or [m, r] is bad, keep that half. When r = l + 1 the two chairs have the same color: answer l.
// Queries: 1 + ceil(log2 n) <= 19 of the allowed 20. Flush every line (endl).
// Local judge: coloredchairs.interactor.cpp (scripts/run_cpp_tests.py joins the two with pipes).

#include <cstdlib>
#include <iostream>
#include <string>

using namespace std;

// Ask "? i", flush, return 'R' or 'B'. Exits if the judge closes the line.
char ask(int i) {
    cout << "? " << i << endl;  // endl = '\n' + flush
    string reply;
    if (!(cin >> reply)) exit(0);
    return reply[0];
}

// [l, r] holds two equal neighbors when the colors at its ends do not fit an alternating stretch.
bool has_pair(int l, char cl, int r, char cr) { return (cl == cr) != ((r - l) % 2 == 0); }

int main() {
    int n;
    cin >> n;
    int l = 1, r = n + 1;        // chair n + 1 is chair 1
    char cl = ask(1), cr = cl;   // [1, n + 1]: same chair, odd length -> holds a pair
    while (r - l > 1) {
        int m = l + (r - l) / 2;  // 2 <= m <= n: always a real chair
        char cm = ask(m);
        if (has_pair(l, cl, m, cm)) r = m, cr = cm;
        else l = m, cl = cm;      // [l, m] alternates, so [m, r] holds the pair
    }
    cout << "! " << l << endl;    // chairs l and l + 1 (chair 1 when l = n) have the same color
    return 0;
}
