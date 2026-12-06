// Brute force for CSES 1735 Range Updates and Sums: change and add up the cells one by one, O(n) per operation.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> t(n + 1);
    for (int i = 1; i <= n; ++i) cin >> t[i];
    while (q--) {
        int type, a, b;
        cin >> type >> a >> b;
        if (type == 3) {
            long long s = 0;
            for (int i = a; i <= b; ++i) s += t[i];
            cout << s << '\n';
            continue;
        }
        long long x;
        cin >> x;
        for (int i = a; i <= b; ++i) t[i] = type == 1 ? t[i] + x : x;
    }
    return 0;
}
