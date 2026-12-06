// Problem: Reservation System
// Judge: AOJ
// Source URL: https://judge.u-aizu.ac.jp/onlinejudge/description.jsp?id=0360
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/interval-trees/reservationsystem/
// Idea: the existing reservations are pairwise disjoint, so sorted by start they are also sorted by end. A std::set
// of (s, f) is enough: only the first reservation with s >= a and the one just before it can overlap [a, b).
// Half-open test: [s, f) and [a, b) overlap when s < b and a < f (touching is not an overlap).
// Complexity: O(N log N) to build, O(log N) for the query.

#include <iostream>
#include <iterator>
#include <set>
#include <utility>

using namespace std;

int main() {
    long long a, b;
    int n;
    cin >> a >> b >> n;
    set<pair<long long, long long>> booked;
    for (int i = 0; i < n; ++i) {
        long long s, f;
        cin >> s >> f;
        booked.insert({s, f});
    }
    bool overlap = false;
    auto it = booked.lower_bound({a, -1});  // first reservation with s >= a
    if (it != booked.end() && it->first < b) overlap = true;
    if (it != booked.begin() && prev(it)->second > a) overlap = true;  // the one starting before a
    cout << (overlap ? 1 : 0) << '\n';
    return 0;
}
