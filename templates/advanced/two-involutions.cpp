// Template: every permutation as two involutions (two rounds of disjoint swaps), and one involution as three xor passes
// Signal: "in each round, swap any number of disjoint pairs", "apply this permutation in few passes / rounds",
//         a permutation that must be realized by operations that can only swap pairs in parallel.
// Assumes: 0-based; a[i] = the position whose content must move to position i (new[i] = old[a[i]]).
//          For "sort the array x", a = pos, where pos[v] is the position of value v.
// Exposes: auto [s, t] = two_involutions(a);   // apply s first, then t: new[i] = old[s[t[i]]] = old[a[i]]
//          vector<pair<int,int>> sw = involution_swaps(s);   // its disjoint transpositions (i < j)
//          bool is_involution(p);
//          int out = xor_pass_output(pos, bit, mate, written, forward);  // one involution in 3 one-way passes
// Complexity: O(n) time and memory for the decomposition and for each pass.
// Main trap: the direction of the permutation (who moves INTO i, not where i goes) and the order of the two
//            rounds; an xor swap of a position with itself zeroes it, so fixed points must have mate = -1.
// Demo input: CSES 1698 Swap Round Sorting (n, then x_1..x_n). Demo output: the minimum number of rounds
//             (0, 1 or 2), then each round: its number of swaps and one swap "i j" (1-based) per line.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/constructive/#permutation-as-two-involutions
//   Problem: https://cses.fi/problemset/task/1698

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

bool is_involution(const vector<int> &p) {
    for (int i = 0; i < (int)p.size(); ++i)
        if (p[p[i]] != i) return false;
    return true;
}

// Cycle c_0 -> c_1 -> ... -> c_{k-1} with a[c_m] = c_{m+1}: t reflects m -> -m, s reflects m -> 1 - m (mod k),
// so s[t[c_m]] = s[c_{-m}] = c_{1+m} = a[c_m].
pair<vector<int>, vector<int>> two_involutions(const vector<int> &a) {
    int n = (int)a.size();
    vector<int> s(n), t(n), cyc;
    vector<char> seen(n, 0);
    for (int start = 0; start < n; ++start) {
        if (seen[start]) continue;
        cyc.clear();
        for (int x = start; !seen[x]; x = a[x]) seen[x] = 1, cyc.push_back(x);
        int k = (int)cyc.size();
        for (int m = 0; m < k; ++m) {
            t[cyc[m]] = cyc[(k - m) % k];
            s[cyc[m]] = cyc[(1 - m + k) % k];
        }
    }
    return {s, t};
}

vector<pair<int, int>> involution_swaps(const vector<int> &s) {
    vector<pair<int, int>> sw;
    for (int i = 0; i < (int)s.size(); ++i)
        if (i < s[i]) sw.push_back({i, s[i]});
    return sw;
}

// One pass over bits in a fixed direction; mate[i] = partner of i in the involution, or -1 for a fixed point.
// The partner visited LATER in this pass takes the xor of the value already written for the earlier one.
// Three consecutive passes (directions alternate) do x ^= y; y ^= x; x ^= y on every pair: a full swap.
int xor_pass_output(int pos, int bit, const vector<int> &mate, const vector<int> &written, bool forward) {
    int j = mate[pos];
    if (j < 0) return bit;
    bool earlier = forward ? j < pos : j > pos;
    return earlier ? bit ^ written[j] : bit;
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<int> pos(n);
    for (int i = 0; i < n; ++i) {
        int x;
        scanf("%d", &x);
        pos[x - 1] = i;  // value x - 1 must move to position x - 1
    }
    vector<vector<pair<int, int>>> rounds;
    bool identity = true;
    for (int i = 0; i < n; ++i) identity &= pos[i] == i;
    if (!identity) {
        if (is_involution(pos)) {
            rounds.push_back(involution_swaps(pos));
        } else {
            auto [s, t] = two_involutions(pos);
            rounds.push_back(involution_swaps(s));
            rounds.push_back(involution_swaps(t));
        }
    }
    printf("%d\n", (int)rounds.size());
    for (auto &r : rounds) {
        printf("%d\n", (int)r.size());
        for (auto [i, j] : r) printf("%d %d\n", i + 1, j + 1);
    }
    return 0;
}
