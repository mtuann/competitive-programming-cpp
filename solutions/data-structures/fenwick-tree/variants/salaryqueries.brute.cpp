// Brute force for CSES 1144 Salary Queries: keep the salaries in an array; "? a b" scans all n, O(nq).
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> p(n + 1);
    for (int i = 1; i <= n; ++i) cin >> p[i];
    while (q--) {
        char t;
        long long a, b;
        cin >> t >> a >> b;
        if (t == '!') p[a] = b;
        else {
            int c = 0;
            for (int i = 1; i <= n; ++i) c += a <= p[i] && p[i] <= b;
            cout << c << '\n';
        }
    }
    return 0;
}
