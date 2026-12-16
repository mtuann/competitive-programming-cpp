// Brute force for CF 380C: for each query, scan s[l..r] with a counter of open brackets; every ')' that finds an
// open '(' adds one pair (greedy matching is optimal). O(len) per query.
#include <iostream>
#include <string>

using namespace std;

int main() {
    string s;
    int m;
    if (!(cin >> s >> m)) return 0;
    while (m--) {
        int l, r;
        cin >> l >> r;
        int open = 0, pairs = 0;
        for (int i = l - 1; i <= r - 1; ++i) {
            if (s[i] == '(') ++open;
            else if (open > 0) { --open; ++pairs; }
        }
        cout << 2 * pairs << '\n';
    }
    return 0;
}
