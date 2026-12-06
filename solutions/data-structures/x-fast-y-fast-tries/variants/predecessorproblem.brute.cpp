// Brute force for Predecessor Problem (Library Checker): a 0/1 array and linear scans, O(N) per query.
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    vector<char> t(n + 1);
    scanf("%s", t.data());
    vector<char> in(n);
    for (int i = 0; i < n; i++) in[i] = t[i] == '1';
    while (q--) {
        int c, k;
        scanf("%d %d", &c, &k);
        if (c == 0) in[k] = 1;
        else if (c == 1) in[k] = 0;
        else if (c == 2) printf("%d\n", (int)in[k]);
        else if (c == 3) {
            int r = k;
            while (r < n && !in[r]) r++;
            printf("%d\n", r < n ? r : -1);
        } else {
            int r = k;
            while (r >= 0 && !in[r]) r--;
            printf("%d\n", r);
        }
    }
    return 0;
}
