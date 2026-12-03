// Brute force for CSES 1740 Intersection Points: every horizontal against every vertical, O(h * v).
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> hx1, hx2, hy, vx, vy1, vy2;
    for (int i = 0; i < n; ++i) {
        long long x1, y1, x2, y2;
        scanf("%lld %lld %lld %lld", &x1, &y1, &x2, &y2);
        if (y1 == y2) hx1.push_back(x1), hx2.push_back(x2), hy.push_back(y1);
        else vx.push_back(x1), vy1.push_back(y1), vy2.push_back(y2);
    }
    long long c = 0;
    for (size_t i = 0; i < hy.size(); ++i)
        for (size_t j = 0; j < vx.size(); ++j)
            if (hx1[i] <= vx[j] && vx[j] <= hx2[i] && vy1[j] <= hy[i] && hy[i] <= vy2[j]) ++c;
    printf("%lld\n", c);
    return 0;
}
