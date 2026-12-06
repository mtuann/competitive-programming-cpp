// Brute force for Codeforces 722C Destroying Array: after each destruction, scan the whole array and
// take the largest sum of a run of alive elements. O(n^2); forward in time, no DSU.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    vector<bool> alive(n + 1, true);
    for (int i = 1; i <= n; ++i) {
        int x;
        cin >> x;
        alive[x] = false;
        long long best = 0, run = 0;
        for (int j = 1; j <= n; ++j) {
            run = alive[j] ? run + a[j] : 0;
            best = max(best, run);
        }
        cout << best << '\n';
    }
    return 0;
}
