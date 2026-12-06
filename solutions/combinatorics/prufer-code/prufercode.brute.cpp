// Brute force for CSES 1134 Prüfer Code: replay the encoder backwards without any bookkeeping. At step i a
// vertex is a leaf iff it is still alive and does not occur in code[i..] (each later occurrence is a neighbor
// that is removed later); scan all vertices for the smallest such one, join it to code[i] and delete it.
// Everything is recounted at every step: O(n^3), for small n. The checker re-encodes the answer independently.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> code(n - 2);
    for (int& x : code) cin >> x;
    vector<bool> alive(n + 1, true);
    for (int i = 0; i < n - 2; ++i) {
        // a vertex is a leaf now iff it is alive and does not occur in code[i..]: every later occurrence
        // means a neighbor that is still to be removed, plus one edge to a later vertex
        int leaf = 0;
        for (int v = 1; v <= n && !leaf; ++v)
            if (alive[v] && find(code.begin() + i, code.end(), v) == code.end()) leaf = v;
        cout << leaf << ' ' << code[i] << '\n';
        alive[leaf] = false;
    }
    int a = 0, b = 0;
    for (int v = 1; v <= n; ++v)
        if (alive[v]) (a ? b : a) = v;
    cout << a << ' ' << b << '\n';
    return 0;
}
