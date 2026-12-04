// Problem: Photoshoot (USACO 2020 January, Bronze, problem 2)
// Judge: USACO
// Source URL: https://usaco.org/index.php?page=viewproblem2&cpid=988
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/simulation-complete-search/photoshoot/
// Search the answer space: a[0] decides everything (a[i] = b[i-1] - a[i-1]), so try a[0] = 1, 2, ..., n in
// increasing order, rebuild the rest and keep the first candidate that is a permutation of 1..n. Trying a[0] in
// increasing order makes the first valid one the lexicographically smallest. O(n^2) = 10^6 for n = 1000.
// Arrays are 0-based: a[0..n-1], b[0..n-2]. The USACO judge reads photo.in and writes photo.out; this file uses
// standard input and output.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> b(n - 1);
    for (int &x : b) cin >> x;

    for (int first = 1; first <= n; ++first) {  // candidate value of a[0]
        vector<int> a(n);
        vector<char> used(n + 1, 0);
        a[0] = first;
        bool ok = true;
        for (int i = 0; i < n && ok; ++i) {
            if (i > 0) a[i] = b[i - 1] - a[i - 1];  // forced by b
            if (a[i] < 1 || a[i] > n || used[a[i]]) ok = false;  // not a permutation of 1..n
            else used[a[i]] = 1;
        }
        if (ok) {
            for (int i = 0; i < n; ++i) cout << a[i] << (i + 1 < n ? ' ' : '\n');
            return 0;
        }
    }
    return 0;  // not reached: the statement guarantees a solution
}
