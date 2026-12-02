// Template: backtracking over permutations with pruning
// Use when the answer is an ordering or an assignment "position k gets one unused value",
// and a partial assignment can already be rejected (queens, Latin rows, ordering puzzles).
// Signal: n <= 10 or so for plain permutations; more when the prune rule kills most branches.
// Assumes: values are 0..n-1, each used exactly once; position k is filled after positions 0..k-1.
// Exposes: for_each_permutation(n, ok, visit)
//   ok(p, v)  : may value v be placed at position p.size(), given the prefix p? (the prune rule)
//   visit(p)  : called once for every complete permutation whose every prefix passed ok
//   returns   : the number of complete permutations visited
// Order: permutations are produced in lexicographic order (values are tried from small to large).
// Complexity: O(n) work per tree node; at most n! leaves, usually far fewer after pruning.
// Main trap: forgetting to undo (used[v] = 0, p.pop_back()) after the recursive call returns.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/recursion-backtracking/
// Invariant: when search(p) is called, p is a prefix in which every value is distinct,
//            used[v] == 1 exactly for the values in p, and every prefix of p passed ok.

#include <functional>
#include <iostream>
#include <vector>

using namespace std;

using Prefix = vector<int>;
using OkFn = function<bool(const Prefix &, int)>;
using VisitFn = function<void(const Prefix &)>;

long long permutation_search(int n, Prefix &p, vector<char> &used, const OkFn &ok, const VisitFn &visit) {
    if (static_cast<int>(p.size()) == n) {  // base case: every position is fixed
        visit(p);
        return 1;
    }
    long long found = 0;
    for (int v = 0; v < n; ++v) {
        if (used[v] || !ok(p, v)) continue;  // prune: v cannot extend this prefix
        used[v] = 1;                         // apply the choice
        p.push_back(v);
        found += permutation_search(n, p, used, ok, visit);  // recurse one level deeper
        p.pop_back();                        // undo: restore the caller's state exactly
        used[v] = 0;
    }
    return found;
}

long long for_each_permutation(int n, const OkFn &ok, const VisitFn &visit) {
    Prefix p;
    vector<char> used(n, 0);
    return permutation_search(n, p, used, ok, visit);
}

int main() {
    // n-queens on a 4 x 4 board: row k gets column p[k]; reject a column that shares a diagonal.
    int n = 4;
    auto ok = [](const Prefix &p, int c) {
        int r = static_cast<int>(p.size());
        for (int pr = 0; pr < r; ++pr)
            if (p[pr] - pr == c - r || p[pr] + pr == c + r) return false;
        return true;
    };
    auto print = [](const Prefix &p) {
        for (int c : p) cout << c << ' ';
        cout << '\n';
    };
    cout << for_each_permutation(n, ok, print) << " solutions\n";  // 1 3 0 2 / 2 0 3 1 / 2 solutions
    return 0;
}
