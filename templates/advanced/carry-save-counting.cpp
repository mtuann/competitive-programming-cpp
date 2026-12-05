// Template: counting with half adders and full adders (carry-save reduction): many bits of weight 2^k are combined
//           in parallel rounds, two of weight 2^k -> one of 2^k and one of 2^(k+1) (half adder: a + b = 2c + s),
//           three of weight 2^k -> one of 2^k and one of 2^(k+1) (full adder: a + b + d = 2c + s).
// Signal: "every processor / instance / lane holds a 0 or 1, learn the total in few rounds", only 0/1 may be written
//         (EGOI 2026 Census), a Wallace tree, a bit-sliced counter (64 counts at once in uint64_t words), or a
//         carry chain is the bottleneck: carry-save keeps the sum as a bag of weighted bits and never ripples.
// Assumes: m >= 0 input bits, all of weight 2^0; the true total is < 2^B, so a carry out of column B - 1 is always 0
//          and is dropped (B = 7 for N <= 100). Items are numbered 0..m-1 for the inputs, then m, m+1, ... for the
//          outputs of the adders, in the order they are created.
// Exposes: half_add / full_add on uint64_t words (64 independent lanes);
//          next_counts(counts, kind, B): column sizes after one layer; kind 'H' = half adders on pairs, kind 'F' =
//          full adders on triples plus one half adder on a leftover pair;
//          build_schedule(m, B, plan): the adders of each layer (plan = one 'H' / 'F' per layer) and the live items;
//          plan_until_single(m, B): 'F' layers until every column holds at most one item;
//          best_census_plan(m, B): the plan minimizing 1 + 3 (#F) + 2 (#H) + (items left) + 1, the day count of the
//          Census protocol (write the own bit, then a full-adder layer = 2 reads + 1 write, a half-adder layer =
//          1 read + 1 write, then read every live item and answer);
//          lane_counts(words): for every bit j, how many words have bit j set, by the same circuit on words.
// Complexity: a full adder removes one item, so with S items in B columns one 'F' layer leaves at most (2S + 2B) / 3:
//             O(log m) layers, O(m) adders in total. lane_counts: O(n) word operations for all 64 counts.
// Main trap: a layer must read only items of the previous layer (bits produced in this layer wait), and in Census two
//            instances must never write the same location: the outputs of every adder are fresh items.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/parallel-algorithms/

#include <cstdint>
#include <iostream>
#include <map>
#include <queue>
#include <string>
#include <vector>

using namespace std;

using u64 = uint64_t;

inline void half_add(u64 a, u64 b, u64& s, u64& c) {
    s = a ^ b;
    c = a & b;
}
inline void full_add(u64 a, u64 b, u64 d, u64& s, u64& c) {
    u64 t = a ^ b;
    s = t ^ d;
    c = (a & b) | (t & d);  // majority: at least two of the three are 1
}

vector<long long> next_counts(const vector<long long>& c, char kind, int B) {
    vector<long long> out(B, 0);
    for (int k = 0; k < B; ++k) {
        long long fulls = kind == 'F' ? c[k] / 3 : 0;
        long long rest = c[k] - 3 * fulls;
        long long halfs = kind == 'F' ? (rest == 2) : c[k] / 2;
        rest -= 2 * halfs;
        out[k] += fulls + halfs + rest;                          // sum outputs stay in column k, leftovers pass
        if (k + 1 < B) out[k + 1] += fulls + halfs;              // carries move up; out of column B - 1: dropped
    }
    return out;
}

struct Adder {
    int col;        // weight 2^col of the inputs
    int arity;      // 2 = half adder, 3 = full adder
    int in[3];      // input items (in[2] unused for a half adder)
    int sum, carry; // output items; carry = -1 when col = B - 1 (dropped)
};

struct Schedule {
    vector<vector<Adder>> layers;
    string plan;
    vector<int> col;    // column of every item
    vector<int> live;   // items alive after the last layer
};

Schedule build_schedule(int m, int B, const string& plan) {
    Schedule s;
    s.plan = plan;
    s.col.assign(m, 0);
    vector<vector<int>> bag(B);
    for (int i = 0; i < m; ++i) bag[0].push_back(i);
    for (char kind : plan) {
        vector<vector<int>> next(B);
        vector<Adder> layer;
        auto fresh = [&](int c) {
            s.col.push_back(c);
            return static_cast<int>(s.col.size()) - 1;
        };
        for (int k = 0; k < B; ++k) {
            const vector<int>& v = bag[k];
            size_t i = 0;
            auto add = [&](int arity) {
                Adder a{k, arity, {v[i], v[i + 1], arity == 3 ? v[i + 2] : -1}, 0, -1};
                i += arity;
                a.sum = fresh(k);
                next[k].push_back(a.sum);
                if (k + 1 < B) {
                    a.carry = fresh(k + 1);
                    next[k + 1].push_back(a.carry);
                }
                layer.push_back(a);
            };
            if (kind == 'F') {
                while (i + 3 <= v.size()) add(3);
                if (i + 2 == v.size()) add(2);
            } else {
                while (i + 2 <= v.size()) add(2);
            }
            for (; i < v.size(); ++i) next[k].push_back(v[i]);  // pass through, same item
        }
        s.layers.push_back(layer);
        bag = next;
    }
    for (int k = 0; k < B; ++k)
        for (int x : bag[k]) s.live.push_back(x);
    return s;
}

string plan_until_single(long long m, int B) {
    vector<long long> c(B, 0);
    c[0] = m;
    string plan;
    auto done = [&] {
        for (long long x : c)
            if (x > 1) return false;
        return true;
    };
    while (!done()) {
        c = next_counts(c, 'F', B);
        plan += 'F';
    }
    return plan;
}

// Dijkstra over column-size vectors; the cost of stopping in a state is (items left) + 1 (read them, answer).
string best_census_plan(long long m, int B) {
    using State = vector<long long>;
    map<State, pair<long long, string>> best;
    priority_queue<pair<long long, State>, vector<pair<long long, State>>, greater<>> pq;
    State start(B, 0);
    start[0] = m;
    best[start] = {0, ""};
    pq.push({0, start});
    long long answer = -1;
    string answer_plan;
    while (!pq.empty()) {
        auto [d, st] = pq.top();
        pq.pop();
        if (best[st].first != d) continue;
        long long items = 0;
        for (long long x : st) items += x;
        if (answer >= 0 && d + 1 >= answer) break;  // every later state costs at least d + 1
        if (answer < 0 || d + items + 1 < answer) answer = d + items + 1, answer_plan = best[st].second;
        for (char kind : {'H', 'F'}) {
            State nx = next_counts(st, kind, B);
            if (nx == st) continue;
            long long nd = d + (kind == 'F' ? 3 : 2);
            auto it = best.find(nx);
            if (it == best.end() || nd < it->second.first) {
                best[nx] = {nd, best[st].second + kind};
                pq.push({nd, nx});
            }
        }
    }
    return answer_plan;
}

vector<long long> lane_counts(const vector<u64>& words) {
    int n = static_cast<int>(words.size());
    int B = 1;
    while ((1LL << B) <= n) ++B;  // counts are at most n < 2^B
    Schedule s = build_schedule(n, B, plan_until_single(n, B));
    vector<u64> val(words);
    val.resize(s.col.size(), 0);
    for (const auto& layer : s.layers)
        for (const Adder& a : layer) {
            u64 sum, carry;
            if (a.arity == 3) full_add(val[a.in[0]], val[a.in[1]], val[a.in[2]], sum, carry);
            else half_add(val[a.in[0]], val[a.in[1]], sum, carry);
            val[a.sum] = sum;
            if (a.carry >= 0) val[a.carry] = carry;
        }
    vector<long long> cnt(64, 0);
    for (int x : s.live)
        for (int j = 0; j < 64; ++j)
            if (val[x] >> j & 1) cnt[j] += 1LL << s.col[x];
    return cnt;
}

int main() {
    for (int B : {7}) {
        string all_f = plan_until_single(100000, B);
        string best = best_census_plan(100000, B);
        Schedule s = build_schedule(100000, B, best);
        int days = 2 + static_cast<int>(s.live.size());
        for (char k : best) days += k == 'F' ? 3 : 2;
        cout << "M = 100000: 'F' layers until single: " << all_f.size() << "; best plan " << best << " -> " << days
             << " days\n";
    }
    // M = 100000: 'F' layers until single: 20; best plan FFFFFFFFFFFFFFFFFFF -> 68 days (1 + 19 * 3 + 9 reads + 1)
    vector<u64> w = {0b1011, 0b0110, 0b1110, 0b0011, 0b1000};
    vector<long long> c = lane_counts(w);
    cout << "lane counts of bits 0..3: " << c[0] << ' ' << c[1] << ' ' << c[2] << ' ' << c[3] << '\n';  // 2 4 2 3
    return 0;
}
