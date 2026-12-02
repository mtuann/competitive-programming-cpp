// Test of the local interactor's Judge: replies, the -1 cases (bad range, over the budget), and the k-th zero.
#define main interactor_main
#include "local-interactor.cpp"
#undef main

#include <cassert>

int main() {
    mt19937_64 rng(7);
    for (int round = 0; round < 2000; ++round) {
        int n = 1 + (int)(rng() % 30);
        string bits;
        for (int i = 0; i < n; ++i) bits += char('0' + rng() % 2);
        if (bits.find('0') == string::npos) bits[rng() % n] = '0';
        int zeros = 0;
        for (char c : bits) zeros += c == '0';
        int k = 1 + (int)(rng() % zeros);
        Judge judge(bits, k);
        for (int q = 0; q < 20; ++q) {
            int l = 1 + (int)(rng() % n), r = l + (int)(rng() % (n - l + 1));
            long long want = 0;
            for (int i = l; i <= r; ++i) want += bits[i - 1] - '0';
            assert(judge.query(l, r) == want);
        }
        assert(judge.query(1, 1) == -1);  // the 21st query is over the budget
        int seen = 0, pos = 0;
        for (int i = 1; i <= n && !pos; ++i) if (bits[i - 1] == '0' && ++seen == k) pos = i;
        assert(judge.kth_zero() == pos);
    }
    Judge j("0101", 2);
    assert(j.query(0, 2) == -1 && j.query(3, 2) == -1 && j.query(1, 5) == -1);  // bad ranges
    assert(j.query(1, 4) == 2 && j.kth_zero() == 3);
    cout << "local-interactor: all tests passed\n";
    return 0;
}
