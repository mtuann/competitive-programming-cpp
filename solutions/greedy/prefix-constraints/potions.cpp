// Problem: Potions (Hard Version)
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/1526/C2
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/greedy/prefix-constraints/potions/
// Idea: drink every potion; when the health drops below 0, give back the most harmful potion drunk so far
// (a min-heap of the drunk values). The heap size at the end is the answer.

#include <functional>
#include <iostream>
#include <queue>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    priority_queue<long long, vector<long long>, greater<long long>> drunk;
    long long health = 0;  // up to 2e5 * 1e9 = 2e14: long long
    for (int i = 0; i < n; i++) {
        long long a;
        cin >> a;
        drunk.push(a);
        health += a;
        if (health < 0) {  // the prefix broke: undrink the most negative potion
            health -= drunk.top();
            drunk.pop();
        }
    }
    cout << drunk.size() << '\n';
    return 0;
}
