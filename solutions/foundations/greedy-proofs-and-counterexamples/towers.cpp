// CSES 1073 Towers: process the cubes in the given order; put each cube on top of an existing tower
// whose top cube is strictly larger, or start a new tower. Print the minimum number of towers.
// Limits: 1 <= n <= 2e5, 1 <= k_i <= 1e9.
// Greedy rule: put the cube on the tower whose top is the SMALLEST top strictly larger than the cube;
// start a new tower only when no top is larger. Tested against an exhaustive search before it was
// trusted, then proved three ways (stays ahead, exchange, bound plus construction) on the topic page.
// Complexity: O(n log n) time with a multiset of tops, O(n) memory.
// Assumes: only the tops matter, so the program keeps the multiset of tops, not the towers.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/greedy-proofs-and-counterexamples/
#include <iostream>
#include <set>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    multiset<int> tops;  // equal tops in different towers are both kept
    for (int i = 0; i < n; ++i) {
        int k;
        cin >> k;
        auto it = tops.upper_bound(k);      // smallest top strictly larger than k
        if (it != tops.end()) tops.erase(it);  // the cube goes on that tower...
        tops.insert(k);                     // ...and becomes its new top (or starts a new tower)
    }
    cout << tops.size() << '\n';
    return 0;
}
