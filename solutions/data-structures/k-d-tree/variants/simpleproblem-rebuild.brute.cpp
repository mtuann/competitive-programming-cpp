// Brute force for Luogu P4148: keep the list of additions and scan it for every query.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, type;
    long long last = 0;
    if (scanf("%d", &n) != 1) return 0;
    vector<vector<long long>> add;
    while (scanf("%d", &type) == 1 && type != 3) {
        vector<long long> v(type == 1 ? 3 : 4);
        for (auto& c : v) scanf("%lld", &c), c ^= last;
        if (type == 1) {
            add.push_back(v);
            continue;
        }
        last = 0;
        for (auto& a : add)
            if (v[0] <= a[0] && a[0] <= v[2] && v[1] <= a[1] && a[1] <= v[3]) last += a[2];
        printf("%lld\n", last);
    }
    return 0;
}
