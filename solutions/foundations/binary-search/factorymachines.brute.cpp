// Brute force for CSES 1620 Factory Machines: simulate the factory product by product.
// Machine i finishes products at times k_i, 2 k_i, 3 k_i, ...; a min-heap of "next finish
// time" pops the products in time order, and the m-th pop is the answer. O(m log n): too slow
// for m = 1e9, but obviously correct, so we trust it on small tests.
#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

int main() {
    int n;
    long long m;
    cin >> n >> m;
    vector<long long> k(n);
    // (time the next product of machine i is ready, i)
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> next;
    for (int i = 0; i < n; ++i) {
        cin >> k[i];
        next.push({k[i], i});
    }
    long long time = 0;
    for (long long made = 0; made < m; ++made) {
        auto [t, i] = next.top();
        next.pop();
        time = t;
        next.push({t + k[i], i});
    }
    cout << time << '\n';
    return 0;
}
