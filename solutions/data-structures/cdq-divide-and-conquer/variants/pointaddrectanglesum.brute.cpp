// Brute force for Library Checker Point Add Rectangle Sum: keep every point in a list and scan it for each
// rectangle query. O((N + Q) * Q); small tests only.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> X, Y, W;
    for (int i = 0; i < n; ++i) {
        long long x, y, w;
        cin >> x >> y >> w;
        X.push_back(x), Y.push_back(y), W.push_back(w);
    }
    while (q--) {
        int type;
        cin >> type;
        if (type == 0) {
            long long x, y, w;
            cin >> x >> y >> w;
            X.push_back(x), Y.push_back(y), W.push_back(w);
        } else {
            long long l, d, r, u, s = 0;
            cin >> l >> d >> r >> u;
            for (size_t i = 0; i < X.size(); ++i)
                if (l <= X[i] && X[i] < r && d <= Y[i] && Y[i] < u) s += W[i];
            cout << s << '\n';
        }
    }
    return 0;
}
