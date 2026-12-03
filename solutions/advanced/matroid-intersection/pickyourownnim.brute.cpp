// Brute force for Codeforces Gym 102156D Pick Your Own Nim. Bob wins iff every nonempty subset of
// the n + m picked heaps has a nonzero xor, i.e. the n + m sizes are linearly independent over
// GF(2). Try every pick (one heap per box, box by box), keeping a xor basis of what is picked so
// far and dropping a branch as soon as a new heap is dependent. Prints the first winning pick or -1.
// Exponential in m: small inputs only (the generator keeps the product of box sizes small).
#include <array>
#include <cstdint>
#include <iostream>
#include <vector>
using namespace std;
using u64 = uint64_t;
using Basis = array<u64, 60>;

bool insert(Basis &b, u64 v) {  // false if v is in the span of b
    for (int bit = 59; bit >= 0; --bit) {
        if (!(v >> bit & 1)) continue;
        if (!b[bit]) { b[bit] = v; return true; }
        v ^= b[bit];
    }
    return false;
}

int m;
vector<vector<u64>> boxes;
vector<u64> pick;

bool dfs(int box, const Basis &b) {
    if (box == m) return true;
    for (u64 v : boxes[box]) {
        Basis nb = b;
        if (!insert(nb, v)) continue;
        pick[box] = v;
        if (dfs(box + 1, nb)) return true;
    }
    return false;
}

int main() {
    int n;
    cin >> n;
    Basis b{};
    bool ok = true;
    for (int i = 0; i < n; ++i) {
        u64 v;
        cin >> v;
        if (!insert(b, v)) ok = false;
    }
    cin >> m;
    boxes.assign(m, {});
    pick.assign(m, 0);
    for (auto &box : boxes) {
        int k;
        cin >> k;
        box.resize(k);
        for (u64 &v : box) cin >> v;
    }
    if (!ok || !dfs(0, b)) {
        cout << -1 << '\n';
        return 0;
    }
    for (int i = 0; i < m; ++i) cout << pick[i] << (i + 1 < m ? ' ' : '\n');
    return 0;
}
