// Makespan (repo benchmark, topic Approximation And Relaxation): schedule n jobs on m identical machines so
// that the makespan (the largest machine load) is at most (4/3 - 1/(3m)) times the optimum. Finding the
// optimum is NP-hard (Partition is the case m = 2); Longest Processing Time first (LPT) meets this bound for
// every input (Graham 1969). Same code as lpt_schedule in templates/advanced/approximation-classics.cpp.
// Input: n m, then p_1..p_n (1 <= n, m <= 2 * 10^5, 1 <= p_i <= 10^9).
// Output: the makespan T, then the machine (1..m) of each job.

#include <algorithm>
#include <cstdio>
#include <functional>
#include <numeric>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

// Jobs in `order` go one by one to a machine with the smallest load (ties: smallest machine index).
vector<int> schedule_in_order(const vector<long long>& p, int m, const vector<int>& order) {
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;   // (load, machine)
    for (int k = 0; k < m; ++k) pq.push({0, k});
    vector<int> machine(p.size());
    for (int j : order) {
        auto [load, k] = pq.top();
        pq.pop();
        machine[j] = k;
        pq.push({load + p[j], k});
    }
    return machine;
}

vector<int> lpt_schedule(const vector<long long>& p, int m) {
    vector<int> order(p.size());
    iota(order.begin(), order.end(), 0);
    stable_sort(order.begin(), order.end(), [&](int a, int b) { return p[a] > p[b]; });   // longest first
    return schedule_in_order(p, m, order);
}

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<long long> p(n);
    for (auto& x : p) scanf("%lld", &x);
    vector<int> machine = lpt_schedule(p, m);
    vector<long long> load(m, 0);
    for (int j = 0; j < n; ++j) load[machine[j]] += p[j];
    printf("%lld\n", *max_element(load.begin(), load.end()));
    for (int j = 0; j < n; ++j) printf("%d%c", machine[j] + 1, j + 1 == n ? '\n' : ' ');
    return 0;
}
