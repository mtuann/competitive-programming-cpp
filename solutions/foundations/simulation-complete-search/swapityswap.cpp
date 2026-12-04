// Problem: Swapity Swap (USACO 2020 February, Bronze, problem 3)
// Judge: USACO
// Source URL: https://usaco.org/index.php?page=viewproblem2&cpid=1013
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/simulation-complete-search/swapityswap/
// Simulation with a huge step count: the state is the whole line of cows; one round = two reversals. A round is
// a bijection, so the states repeat with the first repeat at the start: find the period p, then simulate K mod p rounds.
// Positions are 0-based in the vector; the 1-based A1, A2, B1, B2 are converted once, right after reading.
// The period is at most 29 640 for n <= 100 (exhaustive check), so the work is O(n * p), about 6 * 10^6.
// The USACO judge reads swap.in and writes swap.out; this file uses standard input and output.
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

int main() {
    int n;
    long long k;
    int a1, a2, b1, b2;
    cin >> n >> k >> a1 >> a2 >> b1 >> b2;
    --a1, --a2, --b1, --b2;  // 1-based positions -> 0-based indices

    vector<int> cows(n);
    iota(cows.begin(), cows.end(), 1);  // the state: label of the cow at each position
    auto round = [&](vector<int> &v) {  // one step of the process
        reverse(v.begin() + a1, v.begin() + a2 + 1);
        reverse(v.begin() + b1, v.begin() + b2 + 1);
    };

    const vector<int> start = cows;
    long long period = 0;
    do {  // the first state that repeats is the start, because a round can be undone
        round(cows);
        ++period;
    } while (cows != start);

    for (long long r = 0; r < k % period; ++r) round(cows);  // cows == start here
    for (int x : cows) cout << x << '\n';
    return 0;
}
