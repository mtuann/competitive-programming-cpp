// Problem: Inversion Sorting
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/3140
// Topic: interactive problems, read the hidden data first, then act on it
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/interactive-problems/
// Idea: reversing a[i..j] turns every pair inside it around, so the inversion count changes by
// C(j - i + 1, 2) - 2 * inv(i..j). Reverse [1, j] and reverse it back: the two replies X, Y give
// inv(1..j) = (C(j, 2) - (X - Y)) / 2, and the array is unchanged. c_j = inv(1..j) - inv(1..j-1) is the number of
// earlier values greater than a_j, which fixes a_j as the (j - c_j)-th smallest value not used by a_{j+1..n}.
// Then sort by selection: put value i at place i with one reversal. At most 2(n - 1) + (n - 1) = 3n - 3
// operations (one for n = 1) of the allowed 4n. Stop as soon as a reply is 0. Flush every line (endl).
// Local judge: inversionsorting.interactor.cpp (scripts/run_cpp_tests.py joins the two with pipes).

#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <vector>

using namespace std;

// Reverse a[i..j] on the judge's side, flush, return the new inversion count; a reply of 0 means sorted: stop.
long long rev(int i, int j) {
    cout << i << ' ' << j << endl;  // endl = '\n' + flush
    long long inv;
    if (!(cin >> inv) || inv == 0) exit(0);
    return inv;
}

int main() {
    int n;
    cin >> n;
    if (n == 1) rev(1, 1);  // already sorted, but the judge answers only after an operation

    // inv(1..j) for every j, each with a reversal and its undo.
    vector<long long> pre(n + 1, 0);
    for (int j = 2; j <= n; ++j) {
        long long x = rev(1, j);
        long long y = rev(1, j);  // back to the hidden array: y is its inversion count
        pre[j] = ((long long)j * (j - 1) / 2 - (x - y)) / 2;
    }

    // c_j = earlier values greater than a_j; a_j is the (j - c_j)-th smallest value still free (j = n down to 1).
    vector<int> freev(n), a(n + 1);
    for (int v = 1; v <= n; ++v) freev[v - 1] = v;
    for (int j = n; j >= 1; --j) {
        int c = (int)(pre[j] - pre[j - 1]);
        int idx = j - c - 1;  // 0-based rank among the j free values
        a[j] = freev[idx];
        freev.erase(freev.begin() + idx);
    }

    // Selection sort with reversals: value i goes to place i. The last reversal gets the reply 0.
    for (int i = 1; i <= n; ++i) {
        int p = (int)(find(a.begin() + i, a.end(), i) - a.begin());
        if (p != i) {
            reverse(a.begin() + i, a.begin() + p + 1);
            rev(i, p);
        }
    }
    return 0;
}
