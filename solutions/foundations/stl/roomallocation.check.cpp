// Checker for CSES 1164 Room Allocation: any optimal assignment is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// Accepts when the solution prints n + 1 numbers, its room count k equals the minimum, every room
// number is in 1..k, and two customers in one room never overlap (the first one leaves strictly
// before the next one arrives: "the departure day of the first customer is earlier than the arrival
// day of the second customer"). The minimum is computed here from the input (the largest number of
// stays that share a day), so the reference output is not needed and may be empty.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int reject(const char *why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]);
    int n;
    in >> n;
    vector<pair<long long, long long>> stay(n);
    for (auto &[a, b] : stay) in >> a >> b;

    long long k;
    if (!(sol >> k)) return reject("no room count");
    vector<pair<long long, int>> events;  // (day, +1 arrival / -1 the day after departure)
    for (auto &[a, b] : stay) events.push_back({a, 1}), events.push_back({b + 1, -1});
    sort(events.begin(), events.end());  // at one day the departures (-1) come first
    long long open = 0, best = 0;
    for (auto &e : events) best = max(best, open += e.second);
    if (k != best) return reject("the room count is not the minimum");
    if (k < 1 || k > n) return reject("room count out of range");

    vector<vector<pair<long long, long long>>> by_room(k + 1);
    for (int i = 0; i < n; ++i) {
        long long r;
        if (!(sol >> r)) return reject("fewer than n room numbers");
        if (r < 1 || r > k) return reject("a room number is not in 1..k");
        by_room[r].push_back(stay[i]);
    }
    string extra;
    if (sol >> extra) return reject("extra output");
    for (auto &list : by_room) {
        sort(list.begin(), list.end());
        for (size_t i = 0; i + 1 < list.size(); ++i)
            if (list[i].second >= list[i + 1].first) return reject("two stays in one room overlap");
    }
    return 0;
}
