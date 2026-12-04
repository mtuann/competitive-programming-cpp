// Brute force for the repo's Ski Rental benchmark: simulate the threshold rule day by day (rent on days 1..B-1,
// buy on day B), take OPT as the cheaper of "always rent" and "buy on day 1", and find the worst ratio by trying
// every horizon d = 1..2B and reducing the largest fraction. Small B and d only.
#include <iostream>
#include <numeric>
using namespace std;
int main() {
    long long B, q;
    cin >> B >> q;
    auto online = [&](long long d) {
        long long cost = 0;
        for (long long day = 1; day <= d; ++day) {
            if (day == B) { cost += B; break; }
            cost += 1;
        }
        return cost;
    };
    for (long long i = 0; i < q; ++i) {
        long long d;
        cin >> d;
        cout << online(d) << ' ' << min(d, B) << '\n';
    }
    long long bn = 0, bd = 1;
    for (long long d = 1; d <= 2 * B; ++d) {
        long long n = online(d), m = min(d, B);
        if (n * bd > bn * m) bn = n, bd = m;
    }
    long long g = gcd(bn, bd);
    cout << bn / g << ' ' << bd / g << '\n';
}
