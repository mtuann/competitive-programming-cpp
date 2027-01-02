// Brute force for Codeforces 1146H: every set of 5 points; convex position = no point inside a triangle of three others.
#include <iostream>
#include <vector>
using namespace std;

using ll = long long;
ll X[400], Y[400];
int turn(int a, int b, int c) {
    ll t = (X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]);
    return (t > 0) - (t < 0);
}
bool inside(int q, int a, int b, int c) { return turn(a, b, q) == turn(b, c, q) && turn(b, c, q) == turn(c, a, q); }

int main() {
    int n;
    cin >> n;
    for (int i = 0; i < n; ++i) cin >> X[i] >> Y[i];
    ll ans = 0;
    vector<int> t(5);
    for (t[0] = 0; t[0] < n; ++t[0])
        for (t[1] = t[0] + 1; t[1] < n; ++t[1])
            for (t[2] = t[1] + 1; t[2] < n; ++t[2])
                for (t[3] = t[2] + 1; t[3] < n; ++t[3])
                    for (t[4] = t[3] + 1; t[4] < n; ++t[4]) {
                        bool convex = true;
                        for (int q = 0; q < 5; ++q)
                            for (int a = 0; a < 5; ++a)
                                for (int b = a + 1; b < 5; ++b)
                                    for (int c = b + 1; c < 5; ++c)
                                        if (q != a && q != b && q != c && inside(t[q], t[a], t[b], t[c])) convex = false;
                        ans += convex;
                    }
    cout << ans << '\n';
    return 0;
}
