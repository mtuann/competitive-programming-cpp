// Brute force for CSES 1083 Missing Number: mark every number we read, print the unmarked one.
// No arithmetic on large sums, so there is nothing to overflow.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<bool> seen(n + 1, false);
    for (int i = 0; i < n - 1; ++i) {
        int x;
        cin >> x;
        seen[x] = true;
    }
    for (int v = 1; v <= n; ++v) {
        if (!seen[v]) cout << v << '\n';
    }
    return 0;
}
