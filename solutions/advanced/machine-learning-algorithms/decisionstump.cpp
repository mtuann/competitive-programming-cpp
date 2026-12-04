// Problem: Decision Stump Benchmark
// Judge: Repo benchmark
// Source URL: https://www.cs.huji.ac.il/~shais/UnderstandingMachineLearning/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/machine-learning-algorithms/decisionstump/
// Limits (fixed by the note): 1 <= n <= 1e5, 1 <= d <= 5, labels +1 / -1, integer features |x| <= 1e9.
// A stump (j, t, s) predicts s when x_j > t and -s otherwise (t any real number, s = +1 or -1).
// Output: the smallest number of training examples a stump gets wrong.
// Idea: for one feature the prediction changes only between consecutive distinct sorted values, so sweep the
// thresholds in sorted order and keep, for s = +1, errors = (positives at or below t) + (negatives above t);
// s = -1 makes exactly the other n - errors mistakes. O(d n log n).

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n, d;
    if (scanf("%d %d", &n, &d) != 2) return 0;
    vector<int> y(n);
    vector<vector<long long>> x(d, vector<long long>(n));
    for (int i = 0; i < n; ++i) {
        scanf("%d", &y[i]);
        for (int j = 0; j < d; ++j) scanf("%lld", &x[j][i]);
    }
    int negatives = count(y.begin(), y.end(), -1);
    int best = min(negatives, n - negatives);  // t below every value: a constant prediction
    vector<int> id(n);
    for (int j = 0; j < d; ++j) {
        for (int i = 0; i < n; ++i) id[i] = i;
        sort(id.begin(), id.end(), [&](int a, int b) { return x[j][a] < x[j][b]; });
        int err = negatives;  // s = +1, t below everything: every negative is wrong
        for (int p = 0; p < n;) {
            int q = p;
            while (q < n && x[j][id[q]] == x[j][id[p]]) err += y[id[q++]];  // these move to "x <= t": predicted -1
            best = min({best, err, n - err});
            p = q;
        }
    }
    printf("%d\n", best);
    return 0;
}
