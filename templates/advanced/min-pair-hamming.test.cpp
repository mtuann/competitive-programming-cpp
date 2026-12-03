// Stress test: the packed scan against the string scan on random sets (duplicates, k = 1..64, small n).
#define main template_demo_main
#include "min-pair-hamming.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    {
        vector<string> v = {"110111", "001000", "100001", "101000", "101110"};
        vector<uint64_t> m;
        for (auto& s : v) m.push_back(pack_bits(s));
        assert(min_pair_hamming(m) == 1 && min_pair_hamming_strings(v) == 1);
        assert(pack_bits("1") == 1 && pack_bits("01") == 2 && pack_bits(string(64, '1')) == ~uint64_t(0));
    }
    mt19937_64 rng(20261203);
    for (int round = 0; round < 3000; ++round) {
        int k = 1 + (int)(rng() % 64), n = 2 + (int)(rng() % 40);
        int density = (int)(rng() % 3);               // 0: random, 1: few distinct strings (duplicates), 2: sparse ones
        vector<string> pool;
        for (int i = 0; i < 3; ++i) {
            string s(k, '0');
            for (auto& c : s) c = (rng() % 2) ? '1' : '0';
            pool.push_back(s);
        }
        vector<string> v(n, string(k, '0'));
        for (auto& s : v) {
            if (density == 1) s = pool[rng() % 3];
            else
                for (auto& c : s) c = (rng() % (density == 2 ? 10 : 2)) == 1 ? '1' : '0';
        }
        vector<uint64_t> m;
        for (auto& s : v) m.push_back(pack_bits(s));
        assert(min_pair_hamming(m) == min_pair_hamming_strings(v));
    }
    // k = 64 uses the top bit: a pair differing only there
    {
        string a(64, '0'), b(64, '0');
        b[63] = '1';
        assert(min_pair_hamming({pack_bits(a), pack_bits(b)}) == 1);
    }
    cout << "min-pair-hamming: OK\n";
    return 0;
}
