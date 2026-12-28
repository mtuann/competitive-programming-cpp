// Template: fracturing search with include / exclude parts (Lawler-Murty partition): the C best K-member teams
//           of BOI 2019 "Olympiads", a team scoring the sum over K events of its best member's score
// Signal: "the C-th best solution" where the best solution under the constraints "these elements are forced in,
//         those are forbidden" is easy to compute; here: K <= 6 events, N <= 500 contestants, C <= 2000.
// Assumes: contestants 0..n-1 (0-based ids, used only inside), s[i][e] >= 0 the score of contestant i in event e,
//          K <= n, C at most the number of teams (C(n, K)); teams are sets, two teams differ in a member.
// Exposes: vector<long long> k_best_teams(s, K, C): the C best team scores, non-increasing.
// Complexity: O(C * K^2 * n) time (each pop evaluates up to K parts, a part costs O(K * n));
//             O(C * K * n) bytes for the forbidden flags of the queued parts.
// Main trap: the parts must split "my subspace minus my best team" WITHOUT overlap: part i forces the first i - 1
//            members of the best team and forbids member i; forbidding member i alone in every part counts a
//            team once per missing member.
// Demo input: N K C, then N lines of K scores. Demo output: the C-th best total score.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/k-shortest-paths/
//   Task: https://oj.uz/problem/view/BOI19_olympiads

#include <cstdio>
#include <queue>
#include <vector>

using namespace std;

struct Part {
    long long score;     // score of best, the best team of this part
    vector<int> best;    // best[e] = the member picked for event e; best[0..forced-1] are forced
    int forced;          // number of forced members (a prefix of best)
    vector<char> banned; // forbidden contestants
    bool operator<(const Part &o) const { return score < o.score; }
};

// Fills p.best[forced..K-1] greedily: for event e, the best contestant not banned and not yet picked.
// Returns false if too few contestants are left.
static bool evaluate(Part &p, const vector<vector<int>> &s, int K) {
    int n = static_cast<int>(s.size());
    p.best.resize(K);
    vector<char> skip(p.banned);  // forbidden, or already in the team
    for (int q = 0; q < p.forced; ++q) skip[p.best[q]] = 1;
    for (int e = p.forced; e < K; ++e) {
        int pick = -1;
        for (int j = 0; j < n; ++j) {
            if (!skip[j] && (pick < 0 || s[j][e] > s[pick][e])) pick = j;
        }
        if (pick < 0) return false;
        p.best[e] = pick;
        skip[pick] = 1;
    }
    p.score = 0;
    for (int e = 0; e < K; ++e) {
        int mx = 0;
        for (int c : p.best) mx = max(mx, s[c][e]);
        p.score += mx;
    }
    return true;
}

vector<long long> k_best_teams(const vector<vector<int>> &s, int K, int C) {
    int n = static_cast<int>(s.size());
    priority_queue<Part> pq;
    Part root{0, {}, 0, vector<char>(n, 0)};
    if (evaluate(root, s, K)) pq.push(root);
    vector<long long> out;
    while (static_cast<int>(out.size()) < C && !pq.empty()) {
        Part top = pq.top();
        pq.pop();
        out.push_back(top.score);
        // Part i: keep best[0..i-1] forced, forbid best[i]. Disjoint, and together all of top's teams but best.
        for (int i = top.forced; i < K; ++i) {
            Part child{0, vector<int>(top.best.begin(), top.best.begin() + i), i, top.banned};
            child.banned[top.best[i]] = 1;
            if (evaluate(child, s, K)) pq.push(child);
        }
    }
    return out;
}

int main() {
    int n, K, C;
    if (scanf("%d %d %d", &n, &K, &C) != 3) return 0;
    vector<vector<int>> s(n, vector<int>(K));
    for (auto &row : s)
        for (int &x : row) scanf("%d", &x);
    vector<long long> best = k_best_teams(s, K, C);
    printf("%lld\n", best[C - 1]);
    return 0;
}
