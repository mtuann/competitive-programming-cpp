// Template: offline sorted sweep (answer queries in key order, print them in input order)
// Signal: every query is known before any answer is printed, and processing the queries sorted by
// one key (right end r, threshold x, time t) lets the maintained state only grow.
// Assumes: each event and each query has an integer field `key`; a query with key K must see exactly
// the events with key <= K (for a strict "< K" query use the key K - 1, or change <= to <); no answer
// depends on an earlier answer. Query ids are 0..q-1 in input order and the result keeps that order.
// Positions used inside apply / answer follow the problem (the demo: a[1..n], Fenwick 1-based,
// inclusive ranges [l, r]).
// Exposes: offline_sweep(events, queries, apply, answer) -> vector<long long> in input order;
// Fenwick (1-based add / sum / range_sum) for the demo.
// Complexity: O(E log E + Q log Q) for the two sorts, plus E calls of apply and Q calls of answer;
// O(E + Q) extra memory (the sorted copies and the query order).
// Main trap: printing answers in sorted order, or the wrong tie rule (<= vs <) at equal keys.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/offline-tricks/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/offline-tricks/distinctvaluesqueries/

#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

template <class Event, class Query, class Apply, class Answer>
vector<long long> offline_sweep(vector<Event> events, const vector<Query>& queries, Apply apply, Answer answer) {
    sort(events.begin(), events.end(), [](const Event& a, const Event& b) { return a.key < b.key; });
    vector<int> order(queries.size());
    iota(order.begin(), order.end(), 0);
    stable_sort(order.begin(), order.end(), [&](int i, int j) { return queries[i].key < queries[j].key; });

    vector<long long> result(queries.size());
    size_t p = 0;
    for (int id : order) {
        while (p < events.size() && events[p].key <= queries[id].key) {
            apply(events[p]);  // the state now holds every event with key <= this query's key
            ++p;
        }
        result[id] = answer(queries[id]);  // stored at the input position, not the sorted one
    }
    return result;
}

struct Fenwick {  // 1-based: add(i, d) for 1 <= i <= n, sum(r) = d[1] + ... + d[r]
    int n;
    vector<long long> t;
    explicit Fenwick(int n) : n(n), t(n + 1, 0) {}
    void add(int i, long long d) {
        for (; i <= n; i += i & -i) t[i] += d;
    }
    long long sum(int r) const {
        long long s = 0;
        for (; r > 0; r -= r & -r) s += t[r];
        return s;
    }
    long long range_sum(int l, int r) const { return sum(r) - sum(l - 1); }
};

int main() {
    // Demo: for each query (l, r, x), count the i in [l, r] with a[i] <= x (a threshold sweep).
    vector<int> a = {0, 5, 1, 4, 2, 3};  // a[1..5], a[0] unused
    int n = 5;
    struct Event { int key, pos; };
    struct Query { int key, l, r; };
    vector<Event> events;
    for (int i = 1; i <= n; ++i) events.push_back({a[i], i});
    vector<Query> queries = {{3, 1, 5}, {1, 2, 4}, {5, 1, 2}, {0, 1, 5}};

    Fenwick bit(n);
    vector<long long> ans = offline_sweep(
        events, queries, [&](const Event& e) { bit.add(e.pos, 1); },
        [&](const Query& q) { return bit.range_sum(q.l, q.r); });

    for (long long v : ans) cout << v << ' ';  // 3 1 2 0
    cout << '\n';
    return 0;
}
