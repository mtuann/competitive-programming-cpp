// Brute force for CSES 1666 Building Roads: count the components by label propagation over the
// edge list (repeat "both ends take the smaller label" until stable, O(n * m)), print c - 1 and
// join the smallest city of each component to the smallest city of the first component.
#include <iostream>
#include <set>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<pair<int, int>> e(m);
    for (auto &[a, b] : e) cin >> a >> b;
    vector<int> label(n + 1);
    for (int v = 1; v <= n; ++v) label[v] = v;
    for (bool changed = true; changed;) {
        changed = false;
        for (auto [a, b] : e) {
            int x = min(label[a], label[b]);
            if (label[a] != x || label[b] != x) label[a] = label[b] = x, changed = true;
        }
    }
    set<int> reps;
    for (int v = 1; v <= n; ++v) reps.insert(label[v]);
    cout << reps.size() - 1 << '\n';
    for (int r : reps)
        if (r != *reps.begin()) cout << *reps.begin() << ' ' << r << '\n';
    return 0;
}
