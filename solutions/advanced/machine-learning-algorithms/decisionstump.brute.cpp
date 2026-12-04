// Brute force for the Decision Stump Benchmark: every feature j, every threshold t in {min - 1} and the feature's
// values, both signs s; count the mistakes directly. O(d n^2).
#include <algorithm>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, d;
    if (scanf("%d %d", &n, &d) != 2) return 0;
    vector<int> y(n);
    vector<vector<long long>> x(n, vector<long long>(d));
    for (int i = 0; i < n; ++i) {
        scanf("%d", &y[i]);
        for (long long& v : x[i]) scanf("%lld", &v);
    }
    int best = n;
    for (int j = 0; j < d; ++j) {
        vector<long long> ts = {x[0][j] - 1};
        for (int i = 0; i < n; ++i) ts.push_back(x[i][j]), ts[0] = min(ts[0], x[i][j] - 1);
        for (long long t : ts)
            for (int s : {1, -1}) {
                int err = 0;
                for (int i = 0; i < n; ++i) err += (x[i][j] > t ? s : -s) != y[i];
                best = min(best, err);
            }
    }
    printf("%d\n", best);
    return 0;
}
