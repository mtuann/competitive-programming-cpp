// Brute force for the Huffman Coding Benchmark (n <= 12): the optimal cost by a subset DP over all binary
// merge trees (best[S] = sum(S) + min over splits). Prints only the cost; the checker validates the codes.
#include <climits>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> f(n);
    for (auto &v : f) cin >> v;
    vector<long long> sum(1 << n, 0), best(1 << n, LLONG_MAX);
    for (int s = 1; s < (1 << n); s++) {
        int low = __builtin_ctz(s);
        sum[s] = sum[s & (s - 1)] + f[low];
        if ((s & (s - 1)) == 0) {
            best[s] = 0;
            continue;
        }
        for (int a = (s - 1) & s; a > 0; a = (a - 1) & s)
            if (a >> low & 1) best[s] = min(best[s], best[a] + best[s ^ a]);
        best[s] += sum[s];
    }
    cout << best[(1 << n) - 1] << '\n';
    return 0;
}
