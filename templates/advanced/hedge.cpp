// Template: multiplicative weights. Hedge (exponential weights over n experts with losses in [0, 1]), the
//           deterministic weighted-majority vote for 0/1 predictions, and an approximate zero-sum game solver
//           (the row player runs Hedge, the column player best-responds).
// Signal: "n advisors / experts / strategies, each round every one of them is right or wrong (or has a loss in
//         [0, 1]); do almost as well as the best one in hindsight", "at most c * b + d mistakes where b is the best
//         participant's count" (Codeforces 1510I), or "approximate the value of a zero-sum matrix game".
// Assumes: experts 0..n-1; every loss in [0, 1] (rescale [lo, hi] first); eta > 0 is fixed in advance (for the
//          regret bound with horizon T take eta = sqrt(2 ln n / T)); the game matrix has entries in [0, 1], the row
//          player MINIMIZES.
// Exposes: Hedge(n, eta): probs() -> p_t, update(losses) -> the expected loss <p_t, losses> of this round;
//          the cumulative losses L[i]; WeightedMajority(n, beta): predict(votes) and update(votes, outcome);
//          solve_zero_sum(A, T) -> {x, y, lower, upper} with lower <= game value <= upper.
// Complexity: O(n) per round and O(n) memory; the game solver O(T * rows * cols).
// Main trap: weights e^{-eta L_i} underflow after a few thousand rounds: keep cumulative losses and subtract the
//            minimum before exponentiating; the DETERMINISTIC majority can make about 2x the best expert's mistakes
//            (no better is possible), so a 1.3x guarantee needs the randomized version.
// Demo input: n T, then T lines of n losses. Demo output: the algorithm's total expected loss and the best expert's.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/multiplicative-weights/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/multiplicative-weights/isitrated/

#include <algorithm>
#include <cmath>
#include <iostream>
#include <vector>

using namespace std;

struct Hedge {
    int n;
    double eta;
    vector<double> L;  // cumulative loss of each expert

    Hedge(int n_, double eta_) : n(n_), eta(eta_), L(n_, 0.0) {}

    // p_i proportional to exp(-eta * L_i), computed relative to the best expert (no underflow).
    vector<double> probs() const {
        double best = *min_element(L.begin(), L.end());
        vector<double> p(n);
        double s = 0;
        for (int i = 0; i < n; ++i) s += p[i] = exp(-eta * (L[i] - best));
        for (double& x : p) x /= s;
        return p;
    }

    // One round: returns the expected loss <p_t, loss>, then charges every expert.
    double update(const vector<double>& loss) {
        vector<double> p = probs();
        double expected = 0;
        for (int i = 0; i < n; ++i) expected += p[i] * loss[i];
        for (int i = 0; i < n; ++i) L[i] += loss[i];
        return expected;
    }
};

// Deterministic weighted majority (Littlestone-Warmuth): predict the side with more weight; experts that were wrong
// lose a factor beta. Mistakes <= (ln n + m* ln(1/beta)) / ln(2 / (1 + beta)), m* = the best expert's mistakes.
struct WeightedMajority {
    int n;
    double beta;
    vector<int> wrong;  // mistakes of each expert; weight = beta^wrong

    WeightedMajority(int n_, double beta_) : n(n_), beta(beta_), wrong(n_, 0) {}

    int predict(const vector<int>& votes) const {
        int best = *min_element(wrong.begin(), wrong.end());
        double w[2] = {0, 0};
        for (int i = 0; i < n; ++i) w[votes[i]] += pow(beta, wrong[i] - best);
        return w[1] > w[0] ? 1 : 0;  // ties go to 0
    }
    void update(const vector<int>& votes, int outcome) {
        for (int i = 0; i < n; ++i) wrong[i] += votes[i] != outcome;
    }
};

// Zero-sum game, row player minimizes x^T A y, entries in [0, 1]. The row player runs Hedge on the rows for T rounds;
// each round the column player answers with a best column against the current x_t. Returns the averages x (rows) and
// y (columns) and the certified bounds lower = min over rows of (A y)_i <= value <= upper = max over columns of
// (x^T A)_j. upper - lower <= ln(rows) / (eta T) + eta / 2 with eta = sqrt(2 ln(rows) / T).
struct GameSolution {
    vector<double> x, y;
    double lower, upper;
};

GameSolution solve_zero_sum(const vector<vector<double>>& A, int T) {
    int r = (int)A.size(), c = (int)A[0].size();
    double eta = sqrt(2.0 * log(max(r, 2)) / T);
    Hedge h(r, eta);
    vector<double> x(r, 0.0), y(c, 0.0);
    for (int t = 0; t < T; ++t) {
        vector<double> p = h.probs();
        int bj = 0;
        double bv = -1;
        for (int j = 0; j < c; ++j) {  // the column player's best response maximizes p^T A e_j
            double v = 0;
            for (int i = 0; i < r; ++i) v += p[i] * A[i][j];
            if (v > bv) bv = v, bj = j;
        }
        for (int i = 0; i < r; ++i) x[i] += p[i] / T;
        y[bj] += 1.0 / T;
        vector<double> loss(r);
        for (int i = 0; i < r; ++i) loss[i] = A[i][bj];
        h.update(loss);
    }
    double lower = 1e18, upper = -1e18;
    for (int i = 0; i < r; ++i) {
        double v = 0;
        for (int j = 0; j < c; ++j) v += A[i][j] * y[j];
        lower = min(lower, v);
    }
    for (int j = 0; j < c; ++j) {
        double v = 0;
        for (int i = 0; i < r; ++i) v += x[i] * A[i][j];
        upper = max(upper, v);
    }
    return {x, y, lower, upper};
}

int main() {
    int n, T;
    if (!(cin >> n >> T)) return 0;
    Hedge h(n, sqrt(2.0 * log(max(n, 2)) / max(T, 1)));
    double alg = 0;
    for (int t = 0; t < T; ++t) {
        vector<double> loss(n);
        for (double& x : loss) cin >> x;
        alg += h.update(loss);
    }
    cout << alg << ' ' << *min_element(h.L.begin(), h.L.end()) << '\n';
    return 0;
}
