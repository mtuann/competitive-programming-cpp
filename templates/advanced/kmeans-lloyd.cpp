// Template: k-means clustering: Lloyd's iteration from given centers, k-means++ seeding, and the exact
//           1D optimum by dynamic programming over contiguous groups.
// Signal: "split points into k groups, minimize the sum of squared distances to the group means"; in 1D (or
//         after sorting) the exact answer is a partition DP; in higher dimension only heuristics are practical.
// Assumes: points are vector<double> of one dimension d >= 1, 0-based; 1 <= k <= n; lloyd gets k initial centers.
// Exposes: kmeans_cost(pts, centers, assign) = sum |p_i - centers[assign_i]|^2;
//          lloyd(pts, centers, max_rounds) -> {centers, assign, cost, rounds};
//          kmeanspp_seed(pts, k, rng) -> k initial centers (D^2 sampling);
//          kmeans_1d_exact(xs, k) -> the minimum cost over all partitions of the numbers xs into at most k groups.
// Guarantees (proved on the page): lloyd's cost never increases and it stops after finitely many rounds
//          (a point moves only to a strictly closer center); its answer can be arbitrarily worse than the optimum.
//          kmeans_1d_exact is exact: some optimal partition consists of contiguous runs of the sorted values.
//          k-means++ (Arthur and Vassilvitskii 2007, cited): E[cost of the seeds] <= 8 (ln k + 2) * OPT.
// Complexity: lloyd O(rounds * n * k * d) time, O(n + k d) memory; kmeanspp_seed O(n k d);
//             kmeans_1d_exact O(k n^2) time, O(n) memory (n log n for the sort).
// Main trap: Lloyd's answer is a local optimum, not the minimum; ties and empty clusters need a fixed rule
//            (here: stay with the current center on a tie; an empty cluster keeps its old center).
// Demo input: n k, then n numbers. Demo output: the exact 1D cost, then Lloyd's cost from the k smallest values.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/machine-learning-algorithms/

#include <algorithm>
#include <cstdio>
#include <random>
#include <vector>

using namespace std;

using Pt = vector<double>;

double dist2(const Pt& a, const Pt& b) {
    double s = 0;
    for (size_t j = 0; j < a.size(); ++j) s += (a[j] - b[j]) * (a[j] - b[j]);
    return s;
}

double kmeans_cost(const vector<Pt>& pts, const vector<Pt>& centers, const vector<int>& assign) {
    double s = 0;
    for (size_t i = 0; i < pts.size(); ++i) s += dist2(pts[i], centers[assign[i]]);
    return s;
}

struct KMeansResult {
    vector<Pt> centers;
    vector<int> assign;
    double cost;
    int rounds;
};

// Round 0 assigns every point to its nearest center (lowest index on ties). Each round then moves every center
// to the mean of its cluster and reassigns, a point moving only to a STRICTLY closer center. Stops when no point
// moves, or after max_rounds rounds.
KMeansResult lloyd(const vector<Pt>& pts, vector<Pt> centers, int max_rounds) {
    int n = pts.size(), k = centers.size(), d = pts[0].size();
    vector<int> assign(n, 0);
    for (int i = 0; i < n; ++i)
        for (int c = 1; c < k; ++c)
            if (dist2(pts[i], centers[c]) < dist2(pts[i], centers[assign[i]])) assign[i] = c;
    int rounds = 0;
    while (rounds < max_rounds) {
        ++rounds;
        vector<Pt> sum(k, Pt(d, 0));
        vector<int> cnt(k, 0);
        for (int i = 0; i < n; ++i) {
            ++cnt[assign[i]];
            for (int j = 0; j < d; ++j) sum[assign[i]][j] += pts[i][j];
        }
        for (int c = 0; c < k; ++c)
            if (cnt[c] > 0)
                for (int j = 0; j < d; ++j) centers[c][j] = sum[c][j] / cnt[c];
        bool moved = false;
        for (int i = 0; i < n; ++i)
            for (int c = 0; c < k; ++c)
                if (dist2(pts[i], centers[c]) < dist2(pts[i], centers[assign[i]])) assign[i] = c, moved = true;
        if (!moved) break;
    }
    return {centers, assign, kmeans_cost(pts, centers, assign), rounds};
}

// k-means++: the first center uniformly at random, each next one a point chosen with probability proportional
// to its squared distance to the nearest chosen center.
vector<Pt> kmeanspp_seed(const vector<Pt>& pts, int k, mt19937_64& rng) {
    int n = pts.size();
    vector<Pt> centers = {pts[rng() % n]};
    vector<double> d2(n);
    for (int i = 0; i < n; ++i) d2[i] = dist2(pts[i], centers[0]);
    while ((int)centers.size() < k) {
        double total = 0;
        for (double v : d2) total += v;
        int pick = rng() % n;  // every point already is a center (total = 0): any point
        if (total > 0) {
            double r = uniform_real_distribution<double>(0, total)(rng);
            for (pick = 0; pick + 1 < n && r >= d2[pick]; ++pick) r -= d2[pick];
            while (d2[pick] == 0) --pick;  // rounding left r past the last positive weight
        }
        centers.push_back(pts[pick]);
        for (int i = 0; i < n; ++i) d2[i] = min(d2[i], dist2(pts[i], centers.back()));
    }
    return centers;
}

// Exact 1D k-means. After sorting, dp[g][i] = the best cost of the first i values in at most g contiguous groups;
// the cost of a group a[l..r) is sum a^2 - (sum a)^2 / len, from prefix sums.
double kmeans_1d_exact(vector<double> xs, int k) {
    sort(xs.begin(), xs.end());
    int n = xs.size();
    vector<long double> s(n + 1, 0), s2(n + 1, 0);
    for (int i = 0; i < n; ++i) s[i + 1] = s[i] + xs[i], s2[i + 1] = s2[i] + (long double)xs[i] * xs[i];
    auto cost = [&](int l, int r) {  // values l..r-1
        long double t = s[r] - s[l];
        return s2[r] - s2[l] - t * t / (r - l);
    };
    vector<long double> dp(n + 1), nd(n + 1);
    for (int i = 0; i <= n; ++i) dp[i] = i ? cost(0, i) : 0;
    for (int g = 2; g <= k; ++g) {
        nd[0] = 0;
        for (int i = 1; i <= n; ++i) {
            nd[i] = dp[i];
            for (int j = 1; j < i; ++j) nd[i] = min(nd[i], dp[j] + cost(j, i));
        }
        swap(dp, nd);
    }
    return (double)max((long double)0, dp[n]);
}

int main() {
    int n, k;
    if (scanf("%d %d", &n, &k) != 2 || n < 1 || k < 1 || k > n) return 0;
    vector<double> xs(n);
    for (double& v : xs) scanf("%lf", &v);
    printf("%.6f\n", kmeans_1d_exact(xs, k));
    vector<Pt> pts;
    for (double v : xs) pts.push_back({v});
    vector<double> sorted = xs;
    sort(sorted.begin(), sorted.end());
    vector<Pt> init;
    for (int c = 0; c < k; ++c) init.push_back({sorted[c]});
    printf("%.6f\n", lloyd(pts, init, 1000).cost);
    return 0;
}
