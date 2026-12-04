// Brute force for CSES 1641 Sum of Three Values: try every triple of positions i < j < k.
// O(n^3); used on small inputs only. Prints the first triple found, or IMPOSSIBLE.
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    long long x;
    cin >> n >> x;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    for (int i = 1; i <= n; ++i)
        for (int j = i + 1; j <= n; ++j)
            for (int k = j + 1; k <= n; ++k)
                if (a[i] + a[j] + a[k] == x) {
                    cout << i << ' ' << j << ' ' << k << '\n';
                    return 0;
                }
    cout << "IMPOSSIBLE\n";
    return 0;
}
