// Problem: Money Sums
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1745
// Topic: complexity and hardness, pseudo-polynomial subset-sum DP over the total
// Idea: subset sum is NP-hard, but here the total is at most 100 * 1000 = 1e5, so a table indexed by the sum
//   (reach[s] = some subset of the coins read so far sums to s) costs only n * total = 1e7 updates.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/complexity-and-hardness/moneysums/

#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<int> x(n);
    int total = 0;
    for (int &v : x) {
        cin >> v;
        total += v;
    }

    vector<char> reach(total + 1, 0);
    reach[0] = 1;  // the empty set
    for (int v : x)
        for (int s = total; s >= v; --s)  // downward: each coin is used at most once
            if (reach[s - v]) reach[s] = 1;

    vector<int> sums;
    for (int s = 1; s <= total; ++s)
        if (reach[s]) sums.push_back(s);

    string out = to_string(sums.size()) + "\n";
    for (size_t i = 0; i < sums.size(); ++i) out += to_string(sums[i]) + (i + 1 < sums.size() ? " " : "\n");
    cout << out;
    return 0;
}
