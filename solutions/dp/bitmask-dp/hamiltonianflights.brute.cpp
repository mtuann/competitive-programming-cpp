// Brute force for Hamiltonian Flights: try every order of cities 2..n-1 (n <= 9).
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<long long>> cnt(n + 1, vector<long long>(n + 1, 0));
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        cnt[a][b]++;
    }
    const long long MOD = 1'000'000'007;
    if (n == 1) {  // never happens (n >= 2), kept for safety
        cout << 1 << '\n';
        return 0;
    }
    vector<int> mid(n - 2);
    iota(mid.begin(), mid.end(), 2);
    long long total = 0;
    do {
        long long ways = 1;
        int prev = 1;
        for (int v : mid) ways = ways * cnt[prev][v] % MOD, prev = v;
        total = (total + ways * cnt[prev][n]) % MOD;
    } while (next_permutation(mid.begin(), mid.end()));
    cout << total << '\n';
    return 0;
}
