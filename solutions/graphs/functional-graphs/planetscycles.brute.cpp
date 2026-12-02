// Brute force for Planets Cycles: simulate the walk from every planet with a fresh "seen" array and count
// teleports until a planet repeats. O(n^2).
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> t(n + 1);
    for (int v = 1; v <= n; ++v) cin >> t[v];
    for (int s = 1; s <= n; ++s) {
        vector<bool> seen(n + 1, false);
        int v = s, count = 0;
        while (!seen[v]) {
            seen[v] = true;
            v = t[v];
            ++count;
        }
        cout << count << (s < n ? ' ' : '\n');
    }
    return 0;
}
