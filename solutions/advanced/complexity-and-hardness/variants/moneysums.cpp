// Problem: Money Sums
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1745
// Topic: complexity and hardness, pseudo-polynomial subset sum with a bitset (64 sums per machine word)
// Idea: the same reachability table as the main solution, stored as bits: adding a coin v is reach |= reach << v,
//   so the work is n * total / 64 word operations (156 250 at the limits) instead of n * total = 1e7.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/complexity-and-hardness/moneysums/

#include <bitset>
#include <iostream>
#include <string>

using namespace std;

const int MAXS = 100000;  // n * max x = 100 * 1000

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    bitset<MAXS + 1> reach;
    reach[0] = 1;
    for (int i = 0; i < n; ++i) {
        int v;
        cin >> v;
        reach |= reach << v;  // bits shifted past MAXS are dropped; no subset sum exceeds MAXS
    }

    string out = to_string(reach.count() - 1) + "\n";  // minus the empty sum 0
    string list;
    for (int s = 1; s <= MAXS; ++s)
        if (reach[s]) list += (list.empty() ? "" : " ") + to_string(s);
    cout << out << list << "\n";
    return 0;
}
