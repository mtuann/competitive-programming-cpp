// Template: classic approximation algorithms with proved guarantees (one function each).
// Signal: an NP-hard optimization where a provable factor is accepted (scored problems, "within a factor", or a
//   heuristic you want to trust): scheduling on identical machines, bin packing, vertex cover, set cover, MAX-SAT.
// Assumes: 0-based jobs / items / vertices / sets / elements; MAX-SAT uses DIMACS literals: variables 1..n,
//   literal +k = x_k, -k = not x_k. Sizes, weights and costs are non-negative 64-bit integers.
// Exposes (guarantee for every input, OPT = the optimum):
//   list_schedule(p, m)          machine of each job, jobs in the given order to the least loaded machine;
//                                makespan <= (2 - 1/m) OPT                                  (Graham 1966)
//   lpt_schedule(p, m)           same after sorting by size, largest first; <= (4/3 - 1/(3m)) OPT (Graham 1969)
//   first_fit_decreasing(s, C)   bin of each item (every s_i <= C); bins <= 11/9 OPT + 6/9       (Dosa 2007)
//   vertex_cover_matching(n, e)  both ends of a maximal matching; size <= 2 OPT
//   vertex_cover_primal_dual(w, e)  weighted cover by tight vertices; weight <= 2 OPT  (Bar-Yehuda and Even 1981)
//   greedy_set_cover(U, sets, c) chosen sets (every element must be coverable); cost <= H_d OPT, d = largest set
//   maxsat_derandomized(n, cl)   assignment x[1..n] satisfying >= sum over clauses of (1 - 2^-k), k = distinct
//                                literals of the clause (>= 7/8 of the clauses when all have 3)   (Johnson 1974)
// Complexity: scheduling O(n log n + n log m); FFD O(n log n) with a max segment tree over bins; vertex
//   cover O(V + E); set cover O(sum of set sizes * number of picks); MAX-SAT O(n + total clause length).
// Main trap: the guarantee is relative to OPT, never to a quantity you compute; an answer that "looks good" on
//   samples proves nothing. Check every output for feasibility first.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/approximation-and-relaxation/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/approximation-and-relaxation/makespan/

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

vector<int> list_schedule(const vector<long long>& p, int m) {
    vector<int> order(p.size());
    iota(order.begin(), order.end(), 0);
    return schedule_in_order(p, m, order);
}

vector<int> lpt_schedule(const vector<long long>& p, int m) {
    vector<int> order(p.size());
    iota(order.begin(), order.end(), 0);
    stable_sort(order.begin(), order.end(), [&](int a, int b) { return p[a] > p[b]; });   // longest first
    return schedule_in_order(p, m, order);
}

// First Fit Decreasing: largest item first, into the first (lowest-index) bin with enough room.
// A segment tree over bins stores the free room; "first bin with room >= x" is a descent from the root.
vector<int> first_fit_decreasing(const vector<long long>& s, long long cap) {
    int n = (int)s.size(), size = 1;
    while (size < max(n, 1)) size *= 2;
    vector<long long> room(2 * size, cap);    // bins 0..size-1, all empty (only the first n can be used)
    vector<int> order(n), bin(n);
    iota(order.begin(), order.end(), 0);
    stable_sort(order.begin(), order.end(), [&](int a, int b) { return s[a] > s[b]; });
    for (int j : order) {
        int v = 1;
        while (v < size) v = room[2 * v] >= s[j] ? 2 * v : 2 * v + 1;   // leftmost leaf with room
        bin[j] = v - size;
        room[v] -= s[j];
        for (v /= 2; v >= 1; v /= 2) room[v] = max(room[2 * v], room[2 * v + 1]);
    }
    return bin;
}

// Unweighted vertex cover: take both ends of every edge of a greedy maximal matching.
vector<int> vertex_cover_matching(int n, const vector<pair<int, int>>& edges) {
    vector<bool> in(n, false);
    for (auto [u, v] : edges)
        if (!in[u] && !in[v]) in[u] = in[v] = true;   // edge uncovered: add it to the matching
    vector<int> cover;
    for (int v = 0; v < n; ++v) if (in[v]) cover.push_back(v);
    return cover;
}

// Weighted vertex cover, primal-dual: raise the price of each uncovered edge until an endpoint is tight.
vector<int> vertex_cover_primal_dual(const vector<long long>& w, const vector<pair<int, int>>& edges) {
    int n = (int)w.size();
    vector<long long> paid(n, 0);                     // sum of prices of the edges at v (dual row of v)
    for (auto [u, v] : edges) {
        long long ru = w[u] - paid[u], rv = w[v] - paid[v];
        if (ru == 0 || rv == 0) continue;            // already covered by a tight endpoint
        long long y = min(ru, rv);                    // price of edge uv
        paid[u] += y;
        paid[v] += y;
    }
    vector<int> cover;
    for (int v = 0; v < n; ++v) if (paid[v] == w[v]) cover.push_back(v);   // tight vertices
    return cover;
}

// Greedy weighted set cover: repeatedly pick the set with the smallest cost per newly covered element.
vector<int> greedy_set_cover(int universe, const vector<vector<int>>& sets, const vector<long long>& cost) {
    vector<bool> covered(universe, false);
    int left = universe;
    vector<int> chosen;
    while (left > 0) {
        int best = -1;
        long long bestCost = 0, bestNew = 0;
        for (int i = 0; i < (int)sets.size(); ++i) {
            long long fresh = 0;
            for (int e : sets[i]) fresh += !covered[e];
            // cost[i] / fresh < bestCost / bestNew, compared without division
            if (fresh > 0 && (best == -1 || (__int128)cost[i] * bestNew < (__int128)bestCost * fresh))
                best = i, bestCost = cost[i], bestNew = fresh;
        }
        if (best == -1) break;                        // the rest cannot be covered
        chosen.push_back(best);
        for (int e : sets[best]) if (!covered[e]) covered[e] = true, --left;
    }
    return chosen;
}

// MAX-SAT by the method of conditional expectations: fix x_1, x_2, ... in turn, each time to the value that
// does not decrease E[number of satisfied clauses] when the remaining variables are fair coins.
vector<bool> maxsat_derandomized(int n, const vector<vector<int>>& clauses) {
    int c = (int)clauses.size();
    vector<vector<int>> lits(c);                      // distinct literals of each clause
    vector<bool> sat(c, false);                       // satisfied (or a tautology)
    vector<int> open(c);                              // literals whose variable is still unassigned
    vector<vector<pair<int, int>>> occ(n + 1);        // variable -> (clause, sign)
    for (int i = 0; i < c; ++i) {
        lits[i] = clauses[i];
        sort(lits[i].begin(), lits[i].end());
        lits[i].erase(unique(lits[i].begin(), lits[i].end()), lits[i].end());
        for (int l : lits[i]) if (binary_search(lits[i].begin(), lits[i].end(), -l)) sat[i] = true;
        open[i] = (int)lits[i].size();
        for (int l : lits[i]) occ[abs(l)].push_back({i, l > 0 ? 1 : -1});
    }
    auto expect = [&](int i, int k) { return sat[i] ? 1.0 : k == 0 ? 0.0 : 1.0 - 1.0 / (1LL << min(k, 62)); };
    vector<bool> x(n + 1, false);
    for (int v = 1; v <= n; ++v) {
        double gain = 0;                              // E[... | x_v = true] - E[... | x_v = false]
        for (auto [i, sign] : occ[v]) {
            if (sat[i]) continue;
            double now = expect(i, open[i]);
            double whenTrue = sign > 0 ? 1.0 : expect(i, open[i] - 1);
            double whenFalse = sign < 0 ? 1.0 : expect(i, open[i] - 1);
            gain += (whenTrue - now) - (whenFalse - now);
        }
        x[v] = gain >= 0;
        for (auto [i, sign] : occ[v]) {
            if (sat[i]) continue;
            if ((sign > 0) == x[v]) sat[i] = true;
            else --open[i];
        }
    }
    return x;
}

int main() {
    // The worked example: 3 machines, jobs 5 5 4 4 3 3 3 (OPT = 9: 5+4, 5+4, 3+3+3).
    vector<long long> p = {5, 5, 4, 4, 3, 3, 3};
    auto makespan = [&](const vector<int>& mach, int m) {
        vector<long long> load(m, 0);
        for (size_t j = 0; j < p.size(); ++j) load[mach[j]] += p[j];
        return *max_element(load.begin(), load.end());
    };
    printf("LPT %lld\n", makespan(lpt_schedule(p, 3), 3));               // LPT 11 (= (4/3 - 1/9) * 9)
    vector<long long> q = {1, 1, 1, 1, 1, 1, 3};                          // the bad order for list scheduling
    p = q;
    printf("LS %lld LPT %lld\n", makespan(list_schedule(p, 3), 3), makespan(lpt_schedule(p, 3), 3));   // LS 5 LPT 3

    vector<int> bins = first_fit_decreasing({6, 6, 5, 5, 4, 4, 3, 3, 2, 2}, 10);
    printf("FFD bins %d\n", *max_element(bins.begin(), bins.end()) + 1);  // FFD bins 4

    auto x = maxsat_derandomized(3, {{1, 2, 3}, {-1, 2, -3}, {1, -2, 3}, {-1, -2, -3}});
    printf("x = %d %d %d\n", (int)x[1], (int)x[2], (int)x[3]);           // x = 1 1 0 (all 4 clauses satisfied)
    return 0;
}
