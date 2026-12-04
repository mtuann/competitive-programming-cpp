// Stress test: fixed-width fields and base-b digit blocks round-trip on random data (with the exact bit
// count), blocks never overflow their width, and run_isolated really isolates: a global written by the
// encoder is still unset in the decoder's process, while the bits arrive intact.
#define main template_demo_main
#include "communication-harness.cpp"
#undef main

#include <cassert>
#include <random>

static int secret = 0;  // what a careless encoder would use to "pass" data to the decoder

int main() {
    mt19937_64 rng(2026);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    // 1. put / get with random widths 1..40.
    for (int round = 0; round < 2000; ++round) {
        BitWriter out;
        vector<pair<long long, int>> sent;
        int fields = (int)rnd(0, 30);
        size_t total = 0;
        for (int i = 0; i < fields; ++i) {
            int w = (int)rnd(1, 40);
            long long x = (long long)(rng() & ((1ULL << w) - 1));
            out.put(x, w);
            sent.push_back({x, w});
            total += w;
        }
        assert(out.bits.size() == total);
        BitReader in(out.bits);
        for (auto [x, w] : sent) assert(in.get(w) == x);
        assert(in.pos == out.bits.size());
    }

    // 2. digit blocks: every (base, group) with base^group <= 2^width for the smallest such width.
    for (int round = 0; round < 3000; ++round) {
        int base = (int)rnd(2, 12), group = (int)rnd(1, 6), width = 0;
        long long cap = 1;
        for (int j = 0; j < group; ++j) cap *= base;
        while ((1LL << width) < cap) ++width;
        int count = (int)rnd(0, 60);
        vector<int> d(count);
        for (int &x : d) x = (int)rnd(0, base - 1);
        BitWriter out;
        put_digits(out, d, base, group, width);
        assert((int)out.bits.size() == width * ((count + group - 1) / group));
        BitReader in(out.bits);
        assert(get_digits(in, count, base, group, width) == d);
    }

    // 3. the page's numbers: 5 trits fit 8 bits (3^5 = 243 <= 256); 6 trits do not fit 9 bits (3^6 = 729 > 512).
    assert(243 <= 256 && 729 > 512);
    {
        vector<int> trits = {0, 1, 1, 1};  // hub 1 of the Saveit sample
        BitWriter out;
        put_digits(out, trits, 3, 5, 8);
        long long x = 0;
        for (int b : out.bits) x = x * 2 + b;
        assert(x == 39);  // 0*81 + 1*27 + 1*9 + 1*3 + 0 (padding)
    }

    // 4. isolation: the encoder's global write does not reach the parent; the bits do.
    for (int round = 0; round < 20; ++round) {
        int n = (int)rnd(0, 70000);
        vector<int> want(n);
        for (int &b : want) b = (int)(rng() & 1);
        secret = 0;
        vector<int> got = run_isolated([&](BitWriter &out) {
            secret = 42;
            for (int b : want) out.put(b, 1);
        });
        assert(secret == 0);
        assert(got == want);
    }
    cout << "communication-harness: all tests passed\n";
}
