// Problem: Circular Barn (USACO 2016 February, Bronze, problem 2)
// Judge: USACO
// Source URL: https://usaco.org/index.php?page=viewproblem2&cpid=616
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/simulation-complete-search/circularbarn/
// Complete search: try every door s (the candidates), simulate where the cows walk (one pass around the ring),
// keep the smallest total. Rooms are 0-based, r[0..n-1], so the room d steps clockwise of s is (s + d) % n.
// O(n^2) = 10^6 steps for n = 1000; the total is at most 100 * (0 + 1 + ... + 999) < 5 * 10^7.
// The USACO judge reads cbarn.in and writes cbarn.out; this file uses standard input and output.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> r(n);
    for (long long &x : r) cin >> x;

    long long best = -1;
    for (int s = 0; s < n; ++s) {         // candidate: unlock the door of room s
        long long total = 0;              // reset for every candidate
        for (int d = 0; d < n; ++d) {     // the room d steps clockwise of s
            total += d * r[(s + d) % n];  // r of its cows each pass d interior doors
        }
        if (best < 0 || total < best) best = total;
    }
    cout << best << '\n';
    return 0;
}
