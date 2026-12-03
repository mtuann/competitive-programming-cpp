// Brute force for ABC212 H - Nim Counting: cnt[x] = number of sequences of the current length with xor x,
// extended one heap at a time (length 1..N), touching only the nonzero entries. O(N * nonzero * K).
#include <cstdint>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    const uint64_t MOD = 998244353;
    long long N;
    int K;
    cin >> N >> K;
    vector<int> A(K);
    for (auto& x : A) cin >> x;
    const int n = 1 << 16;
    vector<uint64_t> cnt(n, 0), nxt(n, 0);
    vector<int> nz = {0}, nz2;
    vector<char> seen(n, 0);
    cnt[0] = 1;
    uint64_t answer = 0;
    for (long long len = 1; len <= N; ++len) {
        nz2.clear();
        for (int x : nz)
            for (int a : A) {
                int y = x ^ a;
                if (!seen[y]) { seen[y] = 1; nz2.push_back(y); }
                nxt[y] = (nxt[y] + cnt[x]) % MOD;
            }
        for (int x : nz) cnt[x] = 0;
        for (int y : nz2) { cnt[y] = nxt[y]; nxt[y] = 0; seen[y] = 0; }
        nz = nz2;
        for (int y : nz) if (y != 0) answer = (answer + cnt[y]) % MOD;
    }
    cout << answer << '\n';
    return 0;
}
