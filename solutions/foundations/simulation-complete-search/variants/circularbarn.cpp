// Problem: Circular Barn (USACO 2016 February, Bronze, problem 2)
// Judge: USACO
// Source URL: https://usaco.org/index.php?page=viewproblem2&cpid=616
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/simulation-complete-search/circularbarn/
// Variant: O(n) rolling total. T(s) = sum_d d * r[(s + d) % n] is computed once for s = 0; moving the door
// from s to s + 1 brings every other room one door closer (minus C - r[s], C = total cows) and sends the
// r[s] cows of room s the whole way round (plus (n - 1) * r[s]), so T(s + 1) = T(s) - C + n * r[s].
// Rooms are 0-based, r[0..n-1]. O(n) time, O(n) memory.
// The USACO judge reads cbarn.in and writes cbarn.out; this file uses standard input and output.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> r(n);
    long long C = 0;
    for (long long &x : r) {
        cin >> x;
        C += x;
    }

    long long total = 0;  // T(0)
    for (int d = 0; d < n; ++d) total += d * r[d];

    long long best = total;
    for (int s = 0; s + 1 < n; ++s) {
        total = total - C + n * r[s];  // T(s + 1) from T(s)
        if (total < best) best = total;
    }
    cout << best << '\n';
    return 0;
}
