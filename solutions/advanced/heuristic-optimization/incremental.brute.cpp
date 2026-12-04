// Brute force for Incremental Scoring: apply each query, then recompute the satisfaction at the end of day D from
// scratch with the statement's definition, O(26 D) per query.

#include <cstdio>
#include <vector>

using namespace std;

const int K = 26;

int main() {
    int D;
    if (scanf("%d", &D) != 1) return 0;
    vector<long long> c(K);
    for (auto& x : c) scanf("%lld", &x);
    vector<vector<long long>> s(D + 1, vector<long long>(K));
    for (int d = 1; d <= D; ++d)
        for (auto& x : s[d]) scanf("%lld", &x);
    vector<int> t(D + 1);
    for (int d = 1; d <= D; ++d) scanf("%d", &t[d]);
    int M;
    scanf("%d", &M);
    while (M--) {
        int d, q;
        scanf("%d %d", &d, &q);
        t[d] = q;
        long long S = 0;
        vector<int> last(K + 1, 0);
        for (int day = 1; day <= D; ++day) {
            last[t[day]] = day;
            S += s[day][t[day] - 1];
            for (int i = 1; i <= K; ++i) S -= c[i - 1] * (day - last[i]);
        }
        printf("%lld\n", S);
    }
}
