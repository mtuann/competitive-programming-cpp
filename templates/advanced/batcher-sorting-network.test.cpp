// Stress test: batcher_layers(n) is a sorting network (exhaustively over all 2^n 0-1 inputs for n <= 18, and on
// random permutations and inputs with ties up to n = 600), the comparators of a layer are disjoint, the depth is
// K (K + 1) / 2 with K = ceil(log2 n) and the size is (k^2 - k + 4) 2^(k-2) - 1 for n = 2^k; the 0-1 checker
// rejects a network with one comparator removed; and a simulation of BOI 2021 The Collection Game (the museum may
// swap every compared pair) is solved with at most 45 visits for n <= 500.
#define main template_demo_main
#include "batcher-sorting-network.cpp"
#undef main

#include <cassert>
#include <numeric>
#include <random>

static mt19937_64 rng(20261204);

static int ceil_log2(int n) {
    int k = 0;
    while ((1 << k) < n) ++k;
    return k;
}

static void check_structure(int n, const vector<Layer>& L) {
    int K = ceil_log2(n);
    assert(static_cast<int>(L.size()) <= K * (K + 1) / 2);
    if (n >= 2 && (n & (n - 1)) == 0) {
        assert(static_cast<int>(L.size()) == K * (K + 1) / 2);
        long long size = 0;
        for (const Layer& layer : L) size += layer.size();
        long long expect = (K == 1) ? 1 : (1LL * K * K - K + 4) * (1LL << (K - 2)) - 1;
        assert(size == expect);
    }
    for (const Layer& layer : L) {
        vector<int> used(n, 0);
        for (auto [i, j] : layer) {
            assert(0 <= i && i < j && j < n);
            assert(!used[i] && !used[j]);
            used[i] = used[j] = 1;
        }
    }
}

// The museum: value[room] for rooms 1..n; position x of the network is held by room[x]. Each layer is one visit.
// Returns the number of visits; the answer must list the rooms by decreasing value after the last visit.
static int museum(int n, bool adversary) {
    vector<int> value(n + 1);
    iota(value.begin(), value.end(), 0);
    shuffle(value.begin() + 1, value.end(), rng);
    vector<int> room(n);
    iota(room.begin(), room.end(), 1);
    vector<Layer> L = batcher_layers(n);
    for (const Layer& layer : L) {
        vector<int> scheduled(n + 1, 0);
        vector<int> result;
        for (auto [i, j] : layer) {  // schedule(room[i], room[j])
            int a = room[i], b = room[j];
            assert(!scheduled[a] && !scheduled[b]);  // a room at most once per visit
            scheduled[a] = scheduled[b] = 1;
            if (adversary && rng() % 2) swap(value[a], value[b]);  // the museum swaps right after schedule
        }
        for (auto [i, j] : layer) result.push_back(value[room[i]] > value[room[j]]);  // visit()
        for (size_t c = 0; c < layer.size(); ++c) {
            auto [i, j] = layer[c];
            if (result[c]) swap(room[i], room[j]);  // keep the smaller value at position i: relabel, do not move art
        }
    }
    for (int x = 0; x + 1 < n; ++x) assert(value[room[x]] < value[room[x + 1]]);  // answer = room[n-1], ..., room[0]
    return static_cast<int>(L.size());
}

int main() {
    for (int n = 1; n <= 18; ++n) {
        vector<Layer> L = batcher_layers(n);
        check_structure(n, L);
        assert(sorts_all_01(n, L));
    }
    // The checker can fail: every single comparator of the n = 8 network is needed.
    {
        vector<Layer> L = batcher_layers(8);
        for (size_t a = 0; a < L.size(); ++a)
            for (size_t b = 0; b < L[a].size(); ++b) {
                vector<Layer> cut = L;
                cut[a].erase(cut[a].begin() + static_cast<long>(b));
                assert(!sorts_all_01(8, cut));
            }
    }
    for (int it = 0; it < 400; ++it) {
        int n = 1 + static_cast<int>(rng() % 600);
        vector<Layer> L = batcher_layers(n);
        check_structure(n, L);
        vector<int> a(n);
        for (int& x : a) x = static_cast<int>(rng() % (it % 2 ? 5 : 1000000));  // ties half of the time
        vector<int> b = a;
        apply_network(L, a);
        sort(b.begin(), b.end());
        assert(a == b);
    }
    assert(batcher_layers(500).size() == 45);
    for (int n : {1, 2, 3, 4, 100, 255, 256, 257, 500}) {
        assert(museum(n, false) <= 45);
        assert(museum(n, true) <= 45);
    }
    cout << "batcher-sorting-network: all tests passed\n";
    return 0;
}
