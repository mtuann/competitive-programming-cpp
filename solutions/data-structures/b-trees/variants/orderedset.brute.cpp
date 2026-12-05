// Brute force for Ordered Set: a sorted vector, every operation by a linear scan. O((N + Q) * |S|).
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    vector<int> s(n);
    for (int& a : s) scanf("%d", &a);
    while (q--) {
        int t, x;
        scanf("%d %d", &t, &x);
        int pos = 0;
        while (pos < (int)s.size() && s[pos] < x) pos++;  // first index with s[pos] >= x
        bool has = pos < (int)s.size() && s[pos] == x;
        if (t == 0) {
            if (!has) s.insert(s.begin() + pos, x);
        } else if (t == 1) {
            if (has) s.erase(s.begin() + pos);
        } else if (t == 2) {
            printf("%d\n", x <= (int)s.size() ? s[x - 1] : -1);
        } else if (t == 3) {
            printf("%d\n", pos + (has ? 1 : 0));
        } else if (t == 4) {
            int le = pos + (has ? 1 : 0);  // keys s[0..le-1] are <= x
            printf("%d\n", le > 0 ? s[le - 1] : -1);
        } else {
            printf("%d\n", pos < (int)s.size() ? s[pos] : -1);
        }
    }
    return 0;
}
